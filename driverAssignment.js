const User = require('../models/User');
const Order = require('../models/Order');
const Settings = require('../models/Settings');
const DriverOrderLog = require('../models/DriverOrderLog');

const activeTimers = new Map();

// ── أقل طيار أوردرات نشطة ────────────────────────────────────────────────────
const getLeastLoadedDriver = async (excludeIds = []) => {
  const filter = { role: 'driver', isActive: true };
  if (excludeIds.length) filter._id = { $nin: excludeIds.map(id => id.toString()) };
  const drivers = await User.find(filter);
  if (!drivers.length) return null;
  let minLoad = Infinity, best = null;
  for (const d of drivers) {
    const count = await Order.countDocuments({
      driver: d._id,
      status: { $in: ['accepted', 'preparing', 'picked', 'delivering'] },
    });
    if (count < minLoad) { minLoad = count; best = d; }
  }
  return best;
};

const cancelTimer = (orderId) => {
  const key = String(orderId);
  if (activeTimers.has(key)) {
    clearTimeout(activeTimers.get(key).timer);
    activeTimers.delete(key);
    return true;
  }
  return false;
};

const notifyDriver = (io, driver, orderData) => {
  if (driver.socketId) io.to(driver.socketId).emit('newDelivery', { order: orderData });
  io.to('drivers').emit('newDelivery', { order: orderData });
};

// ── تعيين طيار + بدء تايمر ───────────────────────────────────────────────────
const assignDriverWithTimer = async (io, orderId, forcedExcludeIds = []) => {
  try {
    cancelTimer(orderId);
    const order = await Order.findById(orderId);
    if (!order || !['accepted', 'preparing'].includes(order.status)) return;

    const allExcluded = [...new Set([
      ...forcedExcludeIds.map(String),
      ...(order.skippedDrivers || []).map(String),
    ])];

    const driver = await getLeastLoadedDriver(allExcluded);

    if (!driver) {
      io.to('admins').emit('noDriverAvailable', {
        order: order.toObject(),
        message: `⚠️ لا يوجد طيار متاح للطلب ${order.orderNumber}`
      });
      console.log(`⚠️ No driver available for ${order.orderNumber}`);
      return;
    }

    // عيّن الطيار
    order.driver = driver._id;
    order.currentDriverAssignedAt = new Date();
    order.timeline.push({
      status: order.status,
      label: `تم تعيين الطيار: ${driver.name}`,
      timestamp: new Date(),
      actor: 'النظام التلقائي',
    });
    await order.save();
    await order.populate('driver', 'name phone avatar socketId');

    await DriverOrderLog.create({
      driver: driver._id, order: orderId,
      action: 'assigned', deliveryFee: order.deliveryFee || 0,
    });

    const orderData = order.toObject();
    io.emit('orderUpdated', { order: orderData });
    io.to('admins').emit('driverAssigned', { order: orderData, driver });
    notifyDriver(io, driver, orderData);

    console.log(`🎯 ${order.orderNumber} → ${driver.name} (excluded: ${allExcluded.length})`);

    // ── التايمر ──────────────────────────────────────────────────────────────
    const timeoutMins = await Settings.get('delivery_timeout_minutes', 5);

    const timer = setTimeout(async () => {
      try {
        activeTimers.delete(String(orderId));
        const fresh = await Order.findById(orderId);
        if (!fresh || !['accepted', 'preparing'].includes(fresh.status)) return;
        if (String(fresh.driver) !== String(driver._id)) return; // تغيّر بالفعل

        console.log(`⏰ Timeout: ${driver.name} → ${fresh.orderNumber}`);

        await DriverOrderLog.create({
          driver: driver._id, order: orderId,
          action: 'timeout',
          note: `انتهت مدة ${timeoutMins} دقيقة`,
          deliveryFee: fresh.deliveryFee || 0,
        });

        fresh.skippedDrivers = [...new Set([...(fresh.skippedDrivers||[]).map(String), String(driver._id)])];
        fresh.driver = null;
        fresh.timeline.push({
          status: fresh.status,
          label: `انتهت مدة الطيار ${driver.name} — جاري البحث عن آخر`,
          timestamp: new Date(),
          actor: 'النظام التلقائي',
        });
        await fresh.save();

        io.emit('orderUpdated', { order: fresh.toObject() });
        io.to('admins').emit('driverTimeout', {
          order: fresh.toObject(), driver,
          message: `⏰ انتهت مدة الطيار ${driver.name} للطلب ${fresh.orderNumber}`
        });

        await assignDriverWithTimer(io, orderId, fresh.skippedDrivers.map(String));
      } catch (err) {
        console.error('Timer callback error:', err.message);
      }
    }, timeoutMins * 60 * 1000);

    activeTimers.set(String(orderId), { timer, driverId: String(driver._id) });
  } catch (err) {
    console.error('assignDriverWithTimer error:', err.message);
  }
};

const driverRejectDelivery = async (io, orderId, driverId) => {
  try {
    cancelTimer(orderId);
    const order = await Order.findById(orderId);
    if (!order) return;
    const driver = await User.findById(driverId).select('name');

    await DriverOrderLog.create({
      driver: driverId, order: orderId,
      action: 'rejected', note: 'رفض الطيار استلام الطلب',
      deliveryFee: order.deliveryFee || 0,
    });

    order.skippedDrivers = [...new Set([...(order.skippedDrivers||[]).map(String), String(driverId)])];
    order.driver = null;
    order.timeline.push({
      status: order.status,
      label: `رفض الطيار ${driver?.name||''} — جاري تعيين آخر`,
      timestamp: new Date(), actor: 'النظام التلقائي',
    });
    await order.save();

    io.emit('orderUpdated', { order: order.toObject() });
    io.to('admins').emit('driverRejected', {
      order: order.toObject(), driver,
      message: `🚫 الطيار ${driver?.name} رفض الطلب ${order.orderNumber}`
    });

    await assignDriverWithTimer(io, orderId, order.skippedDrivers.map(String));
  } catch (err) {
    console.error('driverRejectDelivery error:', err.message);
  }
};

const driverAcceptedDelivery = async (orderId, driverId) => {
  cancelTimer(orderId);
  const order = await Order.findById(orderId).catch(() => null);
  await DriverOrderLog.create({
    driver: driverId, order: orderId,
    action: 'accepted', deliveryFee: order?.deliveryFee || 0,
  }).catch(() => {});
};

const driverDelivered = async (orderId, driverId) => {
  cancelTimer(orderId);
  const order = await Order.findById(orderId).catch(() => null);
  await DriverOrderLog.create({
    driver: driverId, order: orderId,
    action: 'delivered', deliveryFee: order?.deliveryFee || 0,
  }).catch(() => {});
};

module.exports = {
  assignDriverWithTimer,
  driverRejectDelivery,
  driverAcceptedDelivery,
  driverDelivered,
  cancelTimer,
  getLeastLoadedDriver,
};
