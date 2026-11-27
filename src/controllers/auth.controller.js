import { login } from '../services/auth.service.js';
import { validateLoginInput } from '../utils/validators.js';

export function loginController(req, res) {
  const credentials = validateLoginInput(req.body);
  res.status(200).json({ data: login(credentials) });
}
