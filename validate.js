const Joi = require('joi');

// Generic validation middleware factory
const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,     // return all errors at once
    allowUnknown: false,   // reject unknown fields
    stripUnknown: true     // remove unknown fields silently
  });

  if (error) {
    const messages = error.details.map(d => d.message).join(', ');
    return res.status(400).json({ message: messages });
  }

  req.body = value; // use sanitized value
  next();
};

// ========================================
// VALIDATION SCHEMAS
// ========================================

const schemas = {
  register: Joi.object({
    name: Joi.string().min(2).max(50).trim().required().messages({
      'string.min': 'الاسم يجب أن يكون على الأقل حرفين',
      'any.required': 'الاسم مطلوب'
    }),
    email: Joi.string().email().lowercase().trim().required().messages({
      'string.email': 'البريد الإلكتروني غير صالح',
      'any.required': 'البريد الإلكتروني مطلوب'
    }),
    password: Joi.string().min(8).max(128).required().messages({
      'string.min': 'كلمة المرور يجب أن تكون 8 أحرف على الأقل',
      'any.required': 'كلمة المرور مطلوبة'
    }),
    phone: Joi.string().pattern(/^[0-9+\-\s]{7,20}$/).optional().allow(''),
    role: Joi.string().valid('client').default('client')
  }),

  login: Joi.object({
    email: Joi.string().email().lowercase().trim().required(),
    password: Joi.string().max(128).required()
  }),

  googleAuth: Joi.object({
    googleId: Joi.string().required(),
    email: Joi.string().email().required(),
    name: Joi.string().max(100).required(),
    avatar: Joi.string().uri().optional().allow('')
  }),

  createProduct: Joi.object({
    name: Joi.string().min(2).max(100).trim().required(),
    description: Joi.string().max(500).optional().allow(''),
    price: Joi.number().min(1).max(10000).required(),
    category: Joi.string().max(50).optional().allow(''),
    image: Joi.string().uri().optional().allow(''),
    available: Joi.boolean().default(true)
  }),

  createOrder: Joi.object({
    items: Joi.array().items(
      Joi.object({
        productId: Joi.string().length(24).required(),
        quantity: Joi.number().integer().min(1).max(20).required()
      })
    ).min(1).max(20).required(),
    address: Joi.string().min(5).max(300).trim().required().messages({
      'string.min': 'العنوان يجب أن يكون على الأقل 5 أحرف'
    }),
    location: Joi.object({
      lat: Joi.number().min(-90).max(90).required(),
      lng: Joi.number().min(-180).max(180).required()
    }).required(),
    notes: Joi.string().max(500).optional().allow('')
  }),

  createUser: Joi.object({
    name: Joi.string().min(2).max(50).trim().required(),
    email: Joi.string().email().lowercase().required(),
    password: Joi.string().min(8).max(128).required(),
    phone: Joi.string().optional().allow(''),
    role: Joi.string().valid('admin', 'driver', 'client').required()
  })
};

module.exports = { validate, schemas };
