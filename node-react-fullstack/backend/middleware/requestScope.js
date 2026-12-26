const { AuthService } = require("../services/authService");
const { createRepositories } = require("../repositories/repositoryFactory");

const repositories = createRepositories();

function requestScope(req, res, next) {
  req.services = {
    authService: new AuthService(repositories.userRepository)
  };

  req.repositories = repositories;

  next();
}

module.exports = {
  requestScope
};