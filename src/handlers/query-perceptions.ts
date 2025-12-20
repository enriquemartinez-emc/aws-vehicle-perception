import { APIGatewayProxyHandler } from "aws-lambda";
import {
  AttributeValue,
  DynamoDBClient,
  QueryCommand,
} from "@aws-sdk/client-dynamodb";
import { unmarshall } from "@aws-sdk/util-dynamodb";

const client = new DynamoDBClient({});
const TABLE_NAME = process.env.TABLE_NAME || "VehiclePerceptions";

export const handler: APIGatewayProxyHandler = async (event) => {
  const { vehicleId, minConfidence, label } = event.queryStringParameters || {};

  if (!vehicleId) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "vehicleId required" }),
    };
  }

  // Build KeyConditionExpression (required for Query - fast on partition key)
  const params: any = {
    TableName: TABLE_NAME,
    KeyConditionExpression: "vehicleId = :vid",
    ExpressionAttributeValues: {
      ":vid": { S: vehicleId },
    },
    ScanIndexForward: false, // Newest first
    Limit: 50, // Pagination - add token later for more
  };

  // Add FilterExpression for labels and confidence (applied server-side)
  const filterParts: string[] = [];
  if (minConfidence || label) {
    if (minConfidence) {
      const conf = parseFloat(minConfidence);
      filterParts.push("contains(labels, :labelMap)"); // We'll build a map to match confidence
      params.ExpressionAttributeValues[":minConf"] = { N: conf.toString() };
      // More precise: loop through list items
      filterParts.push("exists( (#l.#c >= :minConf) )"); // Pseudo - actual needs attribute projection
    }

    if (label) {
      filterParts.push("contains(labels, :labelItem)");
      params.ExpressionAttributeValues[":labelName"] = { S: label };
    }

    if (filterParts.length > 0) {
      params.FilterExpression = filterParts.join(" AND ");
    }
  }

  // Proper way for label filtering (since labels is list of maps)
  if (label || minConfidence) {
    // Example for label name contains
    if (label) {
      params.FilterExpression = "contains(#labels.#name, :labelName)";
      params.ExpressionAttributeNames = {
        "#labels": "labels",
        "#name": "name",
      };
      params.ExpressionAttributeValues[":labelName"] = { S: label };
    }

    // For confidence: more complex - filter items where any label.confidence >= min
    // Best: use a ProjectionExpression to return only matching, or post-filter small results
  }

  try {
    const command = new QueryCommand(params);
    const response = await client.send(command);

    const items = response.Items
      ? response.Items.map((item) =>
          unmarshall(item as Record<string, AttributeValue>)
        )
      : [];

    // Optional post-filter if needed (for complex confidence logic)
    const filtered = items.filter((item: any) => {
      if (!minConfidence && !label) return true;

      return item.labels.some((l: any) => {
        const confOk = minConfidence
          ? l.confidence >= parseFloat(minConfidence)
          : true;
        const labelOk = label ? l.name === label : true;
        return confOk && labelOk;
      });
    });

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(filtered),
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: "Query failed" }) };
  }
};
