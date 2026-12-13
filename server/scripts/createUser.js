require('dotenv').config();

const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const readline = require('readline');
const connectDB = require('../config/db');
const User = require('../models/User');

function ask(question) {
  const prompt = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    prompt.question(question, (answer) => {
      prompt.close();
      resolve(answer.trim());
    });
  });
}

function askForPassword() {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    throw new Error('Account creation must be run in an interactive terminal.');
  }

  return new Promise((resolve, reject) => {
    const input = process.stdin;
    let password = '';

    process.stdout.write('Password (minimum 12 characters): ');
    readline.emitKeypressEvents(input);
    input.setRawMode(true);
    input.resume();

    function finish(error) {
      input.setRawMode(false);
      input.removeListener('keypress', onKeyPress);
      process.stdout.write('\n');

      if (error) {
        reject(error);
      } else {
        resolve(password);
      }
    }

    function onKeyPress(character, key) {
      if (key && key.ctrl && key.name === 'c') {
        finish(new Error('Account creation cancelled.'));
      } else if (key && key.name === 'return') {
        finish();
      } else if (key && key.name === 'backspace') {
        password = password.slice(0, -1);
      } else if (character && !key.ctrl && !key.meta) {
        password += character;
      }
    }

    input.on('keypress', onKeyPress);
  });
}

async function createUser() {
  const name = await ask('Name: ');
  const email = await ask('Email: ');
  const role = (await ask('Role (ADMIN or ENGINEER): ')).toUpperCase();
  const password = await askForPassword();

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('A name and valid email address are required.');
  }

  if (!['ADMIN', 'ENGINEER'].includes(role)) {
    throw new Error('Role must be ADMIN or ENGINEER.');
  }

  if (password.length < 12) {
    throw new Error('Password must be at least 12 characters long.');
  }

  await connectDB();

  const user = new User({ name, email, password, role });
  await user.save();

  console.log(`Created ${role} account for ${user.email}.`);
}

createUser()
  .catch((error) => {
    console.error(`Account creation failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    const mongoose = require('mongoose');
    await mongoose.disconnect();
  });
