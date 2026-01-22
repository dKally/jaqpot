import 'dotenv/config';
import { db } from '../infra/database/index';

async function listUsers() {
  const users = await db.query.CASINO_USERS.findMany();
  
  if (users.length === 0) {
    console.log('No users found in database.');
  } else {
    console.log('Current Users:');
    users.forEach(user => {
      console.log(`- Username: ${user.username}, ID: ${user.id}`);
    });
  }
  process.exit(0);
}

listUsers().catch(console.error);
