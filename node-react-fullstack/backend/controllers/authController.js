async function login(req, res) {
  if (!req.services || !req.services.authService) {
    return res.status(500).json({
      ok: false,
      message: "Auth service is not available."
    });
  }

  try {
    const { login: rawLogin, password } = req.body;
    const result = await req.services.authService.login(rawLogin, password);

    if (!result.ok) {
      return res.status(result.status).json({
        ok: false,
        message: result.message
      });
    }

    return res.json({
      ok: true,
      message: result.message,
      user: result.user
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: `Auth flow failed: ${error.message}`
    });
  }
}

module.exports = {
  login
};