import urllib.request, json, time, urllib.parse

base = "http://localhost:8000/api"

print("Waiting for server to be ready...")
for _ in range(15):
    try:
        r = urllib.request.urlopen(f"{base}/health")
        if r.status == 200:
            break
    except:
        pass
    time.sleep(1)

# 1. Reset
req = urllib.request.Request(f"{base}/reset", method="DELETE")
try:
    r = urllib.request.urlopen(req)
    print("Reset:", json.loads(r.read()))
except Exception as e:
    print("Reset error:", e)

# 2. Upload file
boundary = "boundary12345"
with open(r"c:\Users\krishna\OneDrive\Desktop\ET-hack\backend\data\sample_transactions.csv", "rb") as f:
    csv_data = f.read()

body = (
    f"--{boundary}\r\n"
    f"Content-Disposition: form-data; name=\"files\"; filename=\"sample_transactions.csv\"\r\n"
    f"Content-Type: text/csv\r\n\r\n"
).encode() + csv_data + f"\r\n--{boundary}--\r\n".encode()

req2 = urllib.request.Request(
    f"{base}/upload",
    data=body,
    headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
    method="POST",
)
try:
    r2 = urllib.request.urlopen(req2)
    print("Upload:", json.loads(r2.read()))
except Exception as e:
    print("Upload error:", e)

# 3. Check metrics
try:
    r3 = urllib.request.urlopen(f"{base}/metrics")
    m = json.loads(r3.read())
    print("\n=== METRICS ===")
    print(f"  total_savings_inr:  INR {m['total_savings_inr']:,.0f}")
    print(f"  anomalies_detected: {m['anomalies_detected']}")
    print(f"  actions_taken:      {m['actions_taken']}")
    print(f"  pending_approvals:  {m['pending_approvals']}")
    print(f"  recovered_inr:      INR {m['recovered_inr']:,.0f}")
except Exception as e:
    print("Metrics error:", e)

# 4. Check anomalies
try:
    r4 = urllib.request.urlopen(f"{base}/anomalies")
    anomalies = json.loads(r4.read())
    print(f"\n=== ANOMALIES ({len(anomalies)} detected) ===")
    for a in anomalies:
        savings = a.get("savings_inr", 0)
        amt = a.get("affected_amount_inr", 0)
        print(f"  [{a['type'][:25]:25s}] vendor={a['vendor'][:20]:20s} | amt=INR {amt:>10,.0f} | savings=INR {savings:>12,.0f}")
except Exception as e:
    print("Anomalies error:", e)
