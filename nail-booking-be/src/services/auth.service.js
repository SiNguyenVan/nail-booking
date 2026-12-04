const jwt = require('jsonwebtoken');
const accountRepository = require('../repositories/account.repository');
const { verifyPassword } = require('../utils/hash.util');
const { BadRequestError, UnauthorizedError, ForbiddenError } = require('../responses');

function getJwtConfig() {
  return {
    secret: process.env.JWT_SECRET || 'nail-booking-dev-secret-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  };
}

function login({ identifier, email, phone, password } = {}) {
  const rawLoginId = (identifier ?? email ?? phone ?? '').trim();

  if (!rawLoginId || !password) {
    throw new BadRequestError('Email/phone and password are required');
  }

  const account = accountRepository.findByEmailOrPhone(rawLoginId);
  if (!account || !verifyPassword(password, account.password_hash)) {
    throw new UnauthorizedError('Invalid credentials');
  }

  if (!account.is_active) {
    throw new ForbiddenError('Account is inactive');
  }

  const { secret, expiresIn } = getJwtConfig();
  const payload = {
    sub: account.id,
    id: account.id,
    name: account.name,
    email: account.email,
    phone: account.phone,
    role: account.role,
  };

  const accessToken = jwt.sign(payload, secret, {
    algorithm: 'HS256',
    expiresIn,
  });

  return {
    accessToken,
    tokenType: 'Bearer',
    expiresIn,
    user: {
      id: account.id,
      name: account.name,
      email: account.email,
      phone: account.phone,
      role: account.role,
      locale: account.locale,
    },
  };
}

module.exports = {
  login,
};
