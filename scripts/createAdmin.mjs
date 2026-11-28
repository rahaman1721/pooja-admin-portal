/**
 * Create Admin User in Cognito User Pool
 * Uses AWS SDK v3 (bundled with aws-amplify)
 */
import {
  CognitoIdentityProviderClient,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  AdminAddUserToGroupCommand,
} from '@aws-sdk/client-cognito-identity-provider';

const REGION = 'ap-south-1';
const USER_POOL_ID = 'ap-south-1_Mq5fooYvN';
const ADMIN_EMAIL = 'admin@poojascans.com';
const ADMIN_PASSWORD = 'Admin@2024#Pooja';  // Meets policy: upper, lower, number, symbol, 8+ chars
const ADMIN_NAME = 'Pooja Admin';

const client = new CognitoIdentityProviderClient({ region: REGION });

async function main() {
  console.log('🔧 Creating admin user in Cognito...');
  console.log(`   Pool: ${USER_POOL_ID}`);
  console.log(`   Email: ${ADMIN_EMAIL}`);
  console.log(`   Password: ${ADMIN_PASSWORD}`);
  console.log('');

  try {
    // Step 1: Create user
    const createCmd = new AdminCreateUserCommand({
      UserPoolId: USER_POOL_ID,
      Username: ADMIN_EMAIL,
      UserAttributes: [
        { Name: 'email', Value: ADMIN_EMAIL },
        { Name: 'email_verified', Value: 'true' },
        { Name: 'name', Value: ADMIN_NAME },
      ],
      MessageAction: 'SUPPRESS', // Don't send welcome email
    });

    const createResult = await client.send(createCmd);
    console.log('✅ User created:', createResult.User?.Username);
  } catch (err) {
    if (err.name === 'UsernameExistsException') {
      console.log('ℹ️  User already exists, setting password...');
    } else {
      console.error('❌ Create failed:', err.message);
      console.log('\n💡 If you see "credentials" errors, configure AWS:');
      console.log('   Set environment variables:');
      console.log('   $env:AWS_ACCESS_KEY_ID = "your-key"');
      console.log('   $env:AWS_SECRET_ACCESS_KEY = "your-secret"');
      console.log('   $env:AWS_REGION = "ap-south-1"');
      return;
    }
  }

  try {
    // Step 2: Set permanent password (skip FORCE_CHANGE_PASSWORD)
    const setPwCmd = new AdminSetUserPasswordCommand({
      UserPoolId: USER_POOL_ID,
      Username: ADMIN_EMAIL,
      Password: ADMIN_PASSWORD,
      Permanent: true,
    });
    await client.send(setPwCmd);
    console.log('✅ Password set permanently');
  } catch (err) {
    console.error('❌ Password set failed:', err.message);
  }

  try {
    // Step 3: Add to admin group
    const groupCmd = new AdminAddUserToGroupCommand({
      UserPoolId: USER_POOL_ID,
      Username: ADMIN_EMAIL,
      GroupName: 'admin',
    });
    await client.send(groupCmd);
    console.log('✅ Added to admin group');
  } catch (err) {
    console.log('⚠️  Group add:', err.message);
  }

  console.log('\n🎉 Done! Login credentials:');
  console.log(`   Email:    ${ADMIN_EMAIL}`);
  console.log(`   Password: ${ADMIN_PASSWORD}`);
}

main();
