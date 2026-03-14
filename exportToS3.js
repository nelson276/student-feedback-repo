const AWS    = require("aws-sdk");
const { Parser } = require("json2csv");
const { getAllFeedback } = require("./db");

const s3 = new AWS.S3({ region: process.env.AWS_REGION || "ap-south-1" });

async function exportToS3() {
  // 1️⃣  Pull all rows from RDS
  const rows = await getAllFeedback();

  if (rows.length === 0) {
    return { success: false, message: "No data in RDS to export." };
  }

  // 2️⃣  Convert JSON rows → CSV string
  const fields = ["id", "name", "email", "course", "rating", "comments", "submitted_at"];
  const parser = new Parser({ fields });
  const csv    = parser.parse(rows);

  // 3️⃣  Build a time-stamped S3 key  (Hive-style partitioning)
  const now   = new Date();
  const year  = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const ts    = now.toISOString().replace(/[:.]/g, "-");
  const key   = `data/year=${year}/month=${month}/feedback_${ts}.csv`;

  // 4️⃣  Upload to S3
  await s3.putObject({
    Bucket:      process.env.S3_BUCKET_NAME,
    Key:         key,
    Body:        csv,
    ContentType: "text/csv",
  }).promise();

  console.log(`✅  Exported ${rows.length} rows → s3://${process.env.S3_BUCKET_NAME}/${key}`);

  return {
    success:   true,
    rowCount:  rows.length,
    s3Key:     key,
    s3Uri:     `s3://${process.env.S3_BUCKET_NAME}/${key}`,
    bucketUrl: `https://s3.console.aws.amazon.com/s3/buckets/${process.env.S3_BUCKET_NAME}`,
  };
}

module.exports = { exportToS3 };
