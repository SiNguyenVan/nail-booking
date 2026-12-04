const crypto = require('crypto');
const CryptoJS = require('crypto-js');

function hashPassword(plainPassword) {
  return CryptoJS.SHA256(String(plainPassword)).toString(CryptoJS.enc.Hex);
}

function verifyPassword(plainPassword, storedHash) {
  if (!plainPassword || !storedHash) {
    return false;
  }

  const candidateHash = hashPassword(plainPassword);
  const candidateBuf = Buffer.from(candidateHash, 'utf8');
  const storedBuf = Buffer.from(String(storedHash), 'utf8');

  if (candidateBuf.length !== storedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(candidateBuf, storedBuf);
}

module.exports = {
  hashPassword,
  verifyPassword,
};
