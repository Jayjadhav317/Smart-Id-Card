/**
 * Secure initial admin setup (no hardcoded credentials).
 *
 * Usage:
 *   npm run create-admin -- --name "School Admin" --email admin@school.test --password "S0me-Strong-Pass"
 *   npm run create-admin -- --email admin@school.test --password "New-Pass-123" --reset   (reset a password)
 *
 * Values may also come from ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD environment variables.
 * If the password is omitted you will be prompted for it (input hidden).
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import readline from 'node:readline';
import Admin from '../models/Admin.js';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) args[key] = true;
    else {
      args[key] = next;
      i += 1;
    }
  }
  return args;
}

function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const name = args.name || process.env.ADMIN_NAME || 'Administrator';
  const email = String(args.email || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  let password = args.password || process.env.ADMIN_PASSWORD;

  if (!email) throw new Error('Email is required: --email you@example.com');
  if (!password) password = await promptHidden('Admin password (min 8 chars): ');
  if (!password || password.length < 8) throw new Error('Password must be at least 8 characters');

  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set (create backend/.env first)');
  await mongoose.connect(process.env.MONGO_URI);

  const existing = await Admin.findOne({ email }).select('+password');
  if (existing) {
    if (!args.reset) throw new Error(`Admin ${email} already exists. Use --reset to change its password.`);
    existing.password = password;
    if (args.name) existing.name = name;
    await existing.save();
    console.log(`Password reset for admin ${email}`);
  } else {
    await Admin.create({ name, email, password });
    console.log(`Admin created: ${email}`);
  }
}

main()
  .catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
