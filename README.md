# Student Feedback Portal — AWS Teaching Demo

> **Stack**: Node.js + Express → RDS MySQL → S3 → Athena  
> **Infra**: CloudFormation (EC2 + RDS + S3) + IAM Roles + Resource Groups

---

## Architecture

```
Browser  →  EC2 (Node.js :3000)  →  RDS MySQL (private subnet)
                                         ↓  /api/export
                                      S3 Bucket (CSV)
                                         ↓
                                   AWS Glue / Athena
```
