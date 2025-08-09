const { v4: uuidv4 } = require('uuid');
const { DynamoDBClient, PutItemCommand, ScanCommand } = require('@aws-sdk/client-dynamodb');

const client = new DynamoDBClient({}); // region lấy từ env của Lambda
const TABLE_NAME = process.env.USERS_TABLE;

exports.handler = async (event) => {
  try {
    const method = event.httpMethod;

    if (method === 'POST') {
      if (!event.body) return { statusCode: 400, body: 'Missing body' };
      const body = JSON.parse(event.body || '{}');
      if (!body.name) return { statusCode: 400, body: 'Param "name" is required' };

      const id = uuidv4();

      await client.send(new PutItemCommand({
        TableName: TABLE_NAME,
        Item: {
          id:   { S: id },
          name: { S: body.name },
        },
      }));

      return { statusCode: 200, body: JSON.stringify({ id, name: body.name }) };
    }

    if (method === 'GET') {
      const resp = await client.send(new ScanCommand({ TableName: TABLE_NAME }));
      const items = (resp.Items || []).map(i => ({
        id: i.id?.S,
        name: i.name?.S,
      }));
      return { statusCode: 200, body: JSON.stringify(items) };
    }

    return { statusCode: 405, body: 'Method not allowed' };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ message: 'Internal Server Error' }) };
  }
};