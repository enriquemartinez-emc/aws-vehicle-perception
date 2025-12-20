import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  AdminConfirmSignUpCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { APIGatewayProxyHandler } from "aws-lambda";

const client = new CognitoIdentityProviderClient({});
const USER_POOL_CLIENT_ID = "your-app-client-id";

export const handler: APIGatewayProxyHandler = async (event) => {
  const { email, password, phone } = JSON.parse(event.body || "{}");

  await client.send(
    new SignUpCommand({
      ClientId: USER_POOL_CLIENT_ID,
      Username: email,
      Password: password,
      UserAttributes: [{ Name: "phone_number", Value: phone }],
    })
  );

  // Auto-confirm for simplicity (or send confirmation code)
  await client.send(
    new AdminConfirmSignUpCommand({
      UserPoolId: "your-user-pool-id",
      Username: email,
    })
  );

  return {
    statusCode: 200,
    body: JSON.stringify({ message: "Passenger account created" }),
  };
};
