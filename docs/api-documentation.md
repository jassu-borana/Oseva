# NagarSeva API Documentation

## Base URL
```
https://your-project-id.supabase.co/functions/v1
```

---

## 1. Analyze Image (AI-Powered)

Analyzes an uploaded image to detect civic issues using AI.

### Endpoint
```
POST /analyze-image
```

### Headers
```
Content-Type: application/json
Authorization: Bearer <SUPABASE_ANON_KEY>
```

### Request Body
```json
{
  "imageBase64": "data:image/jpeg;base64,/9j/4AAQSkZJRg..."
}
```

### Response (Success - 200)
```json
{
  "success": true,
  "analysis": {
    "detected_issues": ["Pothole", "Road damage"],
    "sector": "road_transport",
    "description": "Large pothole detected on the road causing traffic hazard",
    "urgency": "high",
    "suggested_title": "Road Pothole - Urgent Repair Needed"
  }
}
```

### Response (Error - 400/500)
```json
{
  "success": false,
  "error": "Error message here"
}
```

---

## 2. Get Statistics

Fetches dashboard statistics for complaints.

### Endpoint
```
GET /get-statistics
```

### Headers
```
Authorization: Bearer <SUPABASE_ANON_KEY>
```

### Response (Success - 200)
```json
{
  "success": true,
  "statistics": {
    "total": 150,
    "pending": 45,
    "in_progress": 30,
    "escalated": 15,
    "resolved": 60,
    "today": 5,
    "thisWeek": 25,
    "thisMonth": 80,
    "escalationLevels": {
      "level_1": 40,
      "level_2": 15,
      "level_3": 5
    },
    "bySector": {
      "road_transport": 30,
      "water_department": 25,
      "electricity_board": 20,
      "municipal_corporation": 35,
      "police_station": 15,
      "health_department": 10,
      "fire_department": 5,
      "panchayat": 8,
      "education_department": 2
    },
    "byCity": {
      "Delhi": 50,
      "Mumbai": 40,
      "Bangalore": 30,
      "Chennai": 20,
      "Kolkata": 10
    },
    "resolutionRate": 40.5,
    "avgResolutionTime": "3.5 days"
  }
}
```

---

## 3. Get Complaint Details

Fetches detailed information about a specific complaint.

### Endpoint
```
GET /get-complaint-details?id={complaint_id}
```

### Headers
```
Authorization: Bearer <SUPABASE_ANON_KEY>
```

### Query Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | Complaint ID |

### Response (Success - 200)
```json
{
  "success": true,
  "complaint": {
    "id": "uuid-here",
    "title": "Pothole on Main Road",
    "description": "Large pothole causing accidents",
    "sector": "road_transport",
    "status": "pending",
    "latitude": 28.6139,
    "longitude": 77.2090,
    "address": "Main Road, Sector 15",
    "city": "Delhi",
    "state": "Delhi",
    "contact_phone": "9876543210",
    "image_url": "https://...",
    "ai_analysis": "...",
    "escalation_level": 1,
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z",
    "user_id": "hidden"
  },
  "escalationHistory": [
    {
      "id": "uuid",
      "from_level": 1,
      "to_level": 2,
      "reason": "No response within 24 hours",
      "escalated_at": "2024-01-16T10:30:00Z"
    }
  ],
  "metrics": {
    "hoursSinceCreation": 48,
    "daysSinceCreation": 2,
    "resolutionTime": null,
    "escalationCount": 1
  }
}
```

### Response (Error - 404)
```json
{
  "error": "Complaint not found"
}
```

---

## 4. Update Complaint Status (Admin Only)

Updates the status of a complaint. Requires admin authentication.

### Endpoint
```
POST /update-complaint-status
```

### Headers
```
Content-Type: application/json
Authorization: Bearer <USER_JWT_TOKEN>
```

### Request Body
```json
{
  "complaintId": "uuid-here",
  "status": "resolved",
  "action": "resolve"
}
```

### Actions Available
| Action | Description | New Status |
|--------|-------------|------------|
| resolve | Mark as resolved | resolved |
| escalate | Escalate to higher level | escalated |
| in_progress | Mark as in progress | in_progress |
| reopen | Reopen a resolved complaint | pending |

### Response (Success - 200)
```json
{
  "success": true,
  "message": "Complaint status updated successfully",
  "complaint": {
    "id": "uuid",
    "status": "resolved",
    "resolved_at": "2024-01-17T10:30:00Z"
  }
}
```

### Response (Error - 403)
```json
{
  "success": false,
  "error": "Unauthorized: Admin access required"
}
```

---

## 5. Auto Escalate (Scheduled/Cron)

Automatically escalates pending complaints older than 24 hours.

### Endpoint
```
POST /auto-escalate
```

### Headers
```
Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>
```

### Response (Success - 200)
```json
{
  "success": true,
  "message": "Auto-escalation completed",
  "escalatedCount": 5,
  "escalatedComplaints": ["uuid1", "uuid2", "uuid3", "uuid4", "uuid5"]
}
```

---

## Database Direct Access (Supabase Client)

### Create Complaint
```javascript
const { data, error } = await supabase
  .from('complaints')
  .insert({
    title: 'Issue Title',
    description: 'Description here',
    sector: 'road_transport',
    latitude: 28.6139,
    longitude: 77.2090,
    address: 'Address here',
    city: 'Delhi',
    state: 'Delhi',
    contact_phone: '9876543210',
    image_url: 'https://...',
    user_id: null // or auth.uid() for logged in users
  });
```

### Get All Complaints
```javascript
const { data, error } = await supabase
  .from('complaints')
  .select('*')
  .order('created_at', { ascending: false });
```

### Get User's Complaints
```javascript
const { data, error } = await supabase
  .from('complaints')
  .select('*')
  .eq('user_id', userId)
  .order('created_at', { ascending: false });
```

### Filter by City
```javascript
const { data, error } = await supabase
  .from('complaints')
  .select('*')
  .eq('city', 'Delhi')
  .order('created_at', { ascending: false });
```

### Filter by Sector
```javascript
const { data, error } = await supabase
  .from('complaints')
  .select('*')
  .eq('sector', 'road_transport');
```

### Filter by Status
```javascript
const { data, error } = await supabase
  .from('complaints')
  .select('*')
  .eq('status', 'pending');
```

---

## Error Codes

| Code | Description |
|------|-------------|
| 400 | Bad Request - Missing required parameters |
| 401 | Unauthorized - Invalid or missing auth token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error |

---

## Rate Limits

| Endpoint | Limit |
|----------|-------|
| analyze-image | 10 requests/minute |
| get-statistics | 60 requests/minute |
| get-complaint-details | 60 requests/minute |
| update-complaint-status | 30 requests/minute |

---

## Webhooks (Optional)

For real-time notifications, you can set up webhooks:

```javascript
// Listen for new complaints
supabase
  .channel('complaints')
  .on('postgres_changes', 
    { event: 'INSERT', schema: 'public', table: 'complaints' },
    (payload) => console.log('New complaint:', payload.new)
  )
  .subscribe();

// Listen for status updates
supabase
  .channel('complaint-updates')
  .on('postgres_changes',
    { event: 'UPDATE', schema: 'public', table: 'complaints' },
    (payload) => console.log('Updated:', payload.new)
  )
  .subscribe();
```
