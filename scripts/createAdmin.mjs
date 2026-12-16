/**
 * Create Admin User in Cognito User Pool
 * Uses AWS SDK v3 — reads credentials strictly from environment variables.
 */
import {
  CognitoIdentityProviderClient,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  AdminAddUserToGroupCommand,
} from '@aws-sdk/client-cognito-identity-provider';

const REGION = process.env.AWS_REGION || 'ap-south-1';
const USER_POOL_ID = process.env.COGNITO_USER_POOL_ID || 'ap-south-1_Mq5fooYvN';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_INIT_PASSWORD = process.env.ADMIN_INIT_PASSWORD;
const ADMIN_NAME = process.env.ADMIN_NAME || 'Pooja Admin';

if (!ADMIN_EMAIL || !ADMIN_INIT_PASSWORD) {
  console.error('Missing required env vars: ADMIN_EMAIL and ADMIN_INIT_PASSWORD must be set.');
  process.exit(1);
}

const client = new CognitoIdentityProviderClient({ region: REGION });

async function main() {
  console.log('Creating Cognito admin user...');
  console.log(`  Pool:  ${USER_POOL_ID}`);
  console.log(`  Email: ${ADMIN_EMAIL}`);

  try {
    const createCmd = new AdminCreateUserCommand({
      UserPoolId: USER_POOL_ID,
      Username: ADMIN_EMAIL,
      UserAttributes: [
        { Name: 'email', Value: ADMIN_EMAIL },
        { Name: 'email_verified', Value: 'true' },
        { Name: 'name', Value: ADMIN_NAME },
      ],
      MessageAction: 'SUPPRESS',
    });
    const createResult = await client.send(createCmd);
    console.log('User created:', createResult.User?.Username);
  } catch (err) {
    if (err.name === 'UsernameExistsException') {
      console.log('User already exists — updating group/password via env...');
    } else {
      console.error('Create failed:', err.message);
      return;
    }
  }

  try {
    const setPwCmd = new AdminSetUserPasswordCommand({
      UserPoolId: USER_POOL_ID,
      Username: ADMIN_EMAIL,
      Password: ADMIN_INIT_PASSWORD,
      Permanent: true,
    });
    await client.send(setPwCmd);
    console.log('Permanent password updated via env var.');
  } catch (err) {
    console.error('Password update error:', err.message);
  }

  try {
    const groupCmd = new AdminAddUserToGroupCommand({
      UserPoolId: USER_POOL_ID,
      Username: ADMIN_EMAIL,
      GroupName: 'admin',
    });
    await client.send(groupCmd);
    console.log('Added user to admin group.');
  } catch (err) {
    console.warn('Group add:', err.message);
  }
}

main();
