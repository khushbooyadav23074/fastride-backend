// backend/src/utils/generateToken.js
import jwt from 'jsonwebtoken';
import config from '../config/config.js'; // Import config for JWT secret

const generateToken = (id) => {
  return jwt.sign({ id }, config.jwtSecret, {
    expiresIn: '30d', // Token expires in 30 days
  });
};

export default generateToken;