import { sendError } from '../utils/apiResponse.js';

function errorHandler(err, req, res, next) {
  console.error('Error:', err.message);

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((item) => item.message);
    return sendError(res, 400, messages.join(', '));
  }

  if (err.code === 11000) {
    return sendError(res, 400, 'Duplicate record already exists.');
  }

  if (err.name === 'CastError') {
    return sendError(res, 400, 'Invalid ID format.');
  }

  return sendError(res, err.statusCode || 500, err.message || 'Internal server error.');
}

export default errorHandler;
