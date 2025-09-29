const auth = require('./auth');
const {
  handleValidationErrors,
  registerValidation,
  loginValidation,
  createChatRoomValidation,
  sendMessageValidation,
  uuidParamValidation,
} = require('./validation');

module.exports = {
  auth,
  handleValidationErrors,
  registerValidation,
  loginValidation,
  createChatRoomValidation,
  sendMessageValidation,
  uuidParamValidation,
};