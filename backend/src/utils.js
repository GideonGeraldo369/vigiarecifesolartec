// Repassa erros de funções async para o tratador de erros do Express.
exports.wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
