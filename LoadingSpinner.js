const LoadingSpinner = ({ text = 'جاري التحميل...' }) => (
  <div className="flex flex-col items-center justify-center py-20">
    <div className="w-12 h-12 border-4 border-orange-200 border-t-orange-500 rounded-full animate-spin mb-4" />
    <p className="text-gray-500 text-sm">{text}</p>
  </div>
);
export default LoadingSpinner;
