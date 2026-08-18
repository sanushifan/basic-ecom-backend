const errorHandler = (err, req, res, next) => {
  if (process.env.NODE_ENV !== 'test') console.error(err);

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({ success: false, message: `${field} already exists` });
  }

  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)[0].message;
    return res.status(422).json({ success: false, message });
  }

  if (err.name === 'CastError')
    return res.status(400).json({ success: false, message: 'Invalid ID format' });

  const statusCode = err.statusCode || 500;
  const message =
    process.env.NODE_ENV === 'production' && statusCode === 500
      ? 'Internal server error'
      : err.message || 'Internal server error';

  res.status(statusCode).json({ success: false, message });
};

export default errorHandler;
