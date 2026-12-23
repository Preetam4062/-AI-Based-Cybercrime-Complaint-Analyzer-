
import re
import csv
import ipaddress
import matplotlib.pyplot as plt

from collections import Counter, defaultdict
from datetime import datetime, timedelta


# ==============================
# CONFIGURATION
# ==============================

BRUTE_FORCE_THRESHOLD = 5
BRUTE_FORCE_WINDOW = timedelta(minutes=5)

report_time = datetime.now().strftime("%d-%m-%Y %H:%M:%S")

timestamp_pattern = re.compile(
    r"^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})"
)

ip_pattern = re.compile(
    r"(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])"
)


# ==============================
# READ SECURITY LOGS
# ==============================

with open("security_logs.txt", "r") as file:
    logs = [line.strip() for line in file if line.strip()]

failed_ips = []

successful_logins = 0
failed_logins = 0
invalid_ips = 0
invalid_timestamps = 0

failed_attempts_seen = Counter()
suspicious_success_ips = {}

# Store timestamped failed attempts for each IP
failed_events = defaultdict(list)


# ==============================
# ANALYZE LOG ENTRIES
# ==============================

for log in logs:

    timestamp_match = timestamp_pattern.search(log)
    ip_match = ip_pattern.search(log)

    event_time = None
    ip_address = None

    # Extract and validate timestamp
    if timestamp_match:

        try:
            event_time = datetime.strptime(
                timestamp_match.group(),
                "%Y-%m-%d %H:%M:%S"
            )

        except ValueError:
            invalid_timestamps += 1

    else:
        invalid_timestamps += 1

    # Extract and validate IP address
    if ip_match:

        ip_address = ip_match.group()

        try:
            ipaddress.IPv4Address(ip_address)

        except ipaddress.AddressValueError:
            invalid_ips += 1
            print("Invalid IP address detected:", ip_address)
            ip_address = None

    # Analyze failed login
    if "Failed login" in log:

        failed_logins += 1

        if ip_address:

            failed_ips.append(ip_address)
            failed_attempts_seen[ip_address] += 1

            if event_time:
                failed_events[ip_address].append(event_time)

    # Analyze successful login
    elif "Successful login" in log:

        successful_logins += 1

        if ip_address and event_time:

            if failed_attempts_seen[ip_address] >= 2:

                suspicious_success_ips[ip_address] = (
                    failed_attempts_seen[ip_address]
                )


# ==============================
# COUNT FAILED ATTEMPTS
# ==============================

ip_counts = Counter(failed_ips)


# ==============================
# LOGIN PERCENTAGES
# ==============================

total_logins = successful_logins + failed_logins

if total_logins > 0:

    success_percentage = (
        successful_logins / total_logins
    ) * 100

    failure_percentage = (
        failed_logins / total_logins
    ) * 100

else:

    success_percentage = 0
    failure_percentage = 0


# ==============================
# IP RISK CLASSIFICATION
# ==============================

ip_risk_data = {}

risk_summary = {
    "HIGH": 0,
    "MEDIUM": 0,
    "LOW": 0
}

for ip, count in ip_counts.items():

    if count >= 5:
        risk = "HIGH"

    elif count >= 2:
        risk = "MEDIUM"

    else:
        risk = "LOW"

    risk_summary[risk] += 1
    ip_risk_data[ip] = risk


# ==============================
# BRUTE FORCE DETECTION
# ==============================

brute_force_alerts = {}

for ip, timestamps in failed_events.items():

    timestamps.sort()

    left = 0

    for right in range(len(timestamps)):

        # Keep only attempts within the five-minute window
        while (
            timestamps[right] - timestamps[left]
            > BRUTE_FORCE_WINDOW
        ):

            left += 1

        attempts_in_window = right - left + 1

        if attempts_in_window >= BRUTE_FORCE_THRESHOLD:

            brute_force_alerts[ip] = {
                "attempts": attempts_in_window,
                "start": timestamps[left],
                "end": timestamps[right]
            }

            break


# ==============================
# DISPLAY MAIN REPORT
# ==============================

print("\n===== CYBERSECURITY LOG ANALYZER =====")

print("Report Generated:", report_time)
print("Total log entries:", len(logs))
print("Successful logins:", successful_logins)
print("Failed logins:", failed_logins)
print("Invalid IP addresses:", invalid_ips)
print("Invalid timestamps:", invalid_timestamps)


# ==============================
# LOGIN STATISTICS
# ==============================

print("\n===== LOGIN ACTIVITY STATISTICS =====")

print(
    "Successful Login Percentage:",
    round(success_percentage, 2), "%"
)

print(
    "Failed Login Percentage:",
    round(failure_percentage, 2), "%"
)


# ==============================
# IP RISK ANALYSIS
# ==============================

print("\n===== IP RISK ANALYSIS =====")

for ip, count in ip_counts.items():

    print(
        ip,
        "-",
        count,
        "failed attempts | Risk:",
        ip_risk_data[ip]
    )


# ==============================
# SECURITY ALERTS
# ==============================

print("\n===== SECURITY ALERTS =====")

high_risk_found = False

for ip, count in ip_counts.items():

    if ip_risk_data[ip] == "HIGH":

        print("WARNING! High-risk activity detected from:", ip)
        print("Failed attempts:", count)

        high_risk_found = True

if not high_risk_found:
    print("No high-risk IP activity detected.")


# ==============================
# SUSPICIOUS LOGIN ACTIVITY
# ==============================

print("\n===== SUSPICIOUS LOGIN ACTIVITY =====")

suspicious_found = False

for ip, count in ip_counts.items():

    if count >= 2:

        print("Suspicious activity detected from:", ip)
        print("Repeated failed attempts:", count)

        suspicious_found = True

if not suspicious_found:
    print("No suspicious login activity detected.")


# ==============================
# FAILED LOGIN FOLLOWED BY SUCCESS
# ==============================

print("\n===== FAILED LOGIN FOLLOWED BY SUCCESS =====")

if suspicious_success_ips:

    for ip, count in suspicious_success_ips.items():

        print(
            "WARNING! Suspicious login pattern detected from:",
            ip
        )

        print("Failed attempts before successful login:", count)

else:

    print("No such suspicious login pattern detected.")


# ==============================
# BRUTE FORCE ALERTS
# ==============================

print("\n===== BRUTE FORCE ATTACK DETECTION =====")

if brute_force_alerts:

    for ip, details in brute_force_alerts.items():

        print("CRITICAL! Possible brute-force attack detected!")
        print("Source IP:", ip)
        print("Failed attempts:", details["attempts"])
        print("Time window: 5 minutes")
        print("First attempt:", details["start"])
        print("Last attempt:", details["end"])

else:

    print("No brute-force attack pattern detected.")


# ==============================
# SECURITY RISK SUMMARY
# ==============================

print("\n===== SECURITY RISK SUMMARY =====")

print("High Risk IPs:", risk_summary["HIGH"])
print("Medium Risk IPs:", risk_summary["MEDIUM"])
print("Low Risk IPs:", risk_summary["LOW"])

print("\nAnalysis completed!")


# ==============================
# GENERATE CSV REPORT
# ==============================

with open("security_report.csv", "w", newline="") as file:

    writer = csv.writer(file)

    writer.writerow([
        "Report Generated",
        "IP Address",
        "Failed Attempts",
        "Risk Level",
        "Suspicious Activity",
        "Suspicious Login Pattern",
        "Brute Force Detected"
    ])

    for ip, count in ip_counts.items():

        risk = ip_risk_data[ip]

        suspicious = "YES" if count >= 2 else "NO"

        login_pattern = (
            "YES" if ip in suspicious_success_ips else "NO"
        )

        brute_force = (
            "YES" if ip in brute_force_alerts else "NO"
        )

        writer.writerow([
            report_time,
            ip,
            count,
            risk,
            suspicious,
            login_pattern,
            brute_force
        ])

print("\nAdvanced security report generated!")


# ==============================
# LOGIN ACTIVITY GRAPH
# ==============================

plt.figure(figsize=(8, 5))

plt.bar(
    ["Successful Logins", "Failed Logins"],
    [successful_logins, failed_logins]
)

plt.title("Login Activity Analysis")
plt.xlabel("Login Type")
plt.ylabel("Number of Logins")

plt.tight_layout()
plt.savefig("login_activity.png")
plt.close()


# ==============================
# IP RISK GRAPH
# ==============================

plt.figure(figsize=(8, 5))

plt.bar(
    ["High Risk", "Medium Risk", "Low Risk"],
    [
        risk_summary["HIGH"],
        risk_summary["MEDIUM"],
        risk_summary["LOW"]
    ]
)

plt.title("IP Risk Analysis")
plt.xlabel("Risk Level")
plt.ylabel("Number of IP Addresses")

plt.tight_layout()
plt.savefig("ip_risk_analysis.png")
plt.close()


# ==============================
# FAILED LOGIN GRAPH
# ==============================

plt.figure(figsize=(9, 5))

plt.bar(
    list(ip_counts.keys()),
    list(ip_counts.values())
)

plt.title("Failed Login Attempts by IP Address")
plt.xlabel("IP Address")
plt.ylabel("Failed Login Attempts")

plt.xticks(rotation=30)

plt.tight_layout()
plt.savefig("failed_logins_by_ip.png")
plt.close()


print("\n===== GRAPHICAL REPORTS GENERATED =====")
print("Login activity graph: login_activity.png")
print("IP risk graph: ip_risk_analysis.png")
print("Failed login graph: failed_logins_by_ip.png")


# ==============================
# DETAILED TEXT REPORT
# ==============================

with open("security_summary.txt", "w") as file:

    file.write("===== CYBERSECURITY SECURITY SUMMARY =====\n\n")

    file.write("Report Generated: " + report_time + "\n\n")

    file.write("===== LOGIN STATISTICS =====\n")

    file.write(f"Total log entries: {len(logs)}\n")
    file.write(f"Successful logins: {successful_logins}\n")
    file.write(f"Failed logins: {failed_logins}\n")
    file.write(f"Invalid IP addresses: {invalid_ips}\n")
    file.write(f"Invalid timestamps: {invalid_timestamps}\n")

    file.write(
        f"Successful login percentage: {success_percentage:.2f}%\n"
    )

    file.write(
        f"Failed login percentage: {failure_percentage:.2f}%\n\n"
    )

    file.write("===== IP RISK ANALYSIS =====\n")

    for ip, count in ip_counts.items():

        risk = ip_risk_data[ip]

        suspicious = "YES" if count >= 2 else "NO"

        login_pattern = (
            "YES" if ip in suspicious_success_ips else "NO"
        )

        brute_force = (
            "YES" if ip in brute_force_alerts else "NO"
        )

        file.write(
            f"{ip} | Failed attempts: {count} | "
            f"Risk: {risk} | Suspicious: {suspicious} | "
            f"Failed-then-success: {login_pattern} | "
            f"Brute force: {brute_force}\n"
        )

    file.write("\n===== FAILED LOGIN FOLLOWED BY SUCCESS =====\n")

    if suspicious_success_ips:

        for ip, count in suspicious_success_ips.items():

            file.write(
                f"{ip} | Failed attempts before success: {count}\n"
            )

    else:

        file.write("No such suspicious login pattern detected.\n")

    file.write("\n===== BRUTE FORCE ATTACK DETECTION =====\n")

    if brute_force_alerts:

        for ip, details in brute_force_alerts.items():

            file.write(f"Possible brute-force attack from: {ip}\n")
            file.write(
                f"Failed attempts: {details['attempts']}\n"
            )      
            file.write(
                f"First attempt: {details['start']}\n"
            )
            file.write(
                f"Last attempt: {details['end']}\n\n"
            )

    else:

        file.write("No brute-force pattern detected.\n")

    file.write("\n===== SECURITY RISK SUMMARY =====\n")

    file.write(f"High Risk IPs: {risk_summary['HIGH']}\n")
    file.write(f"Medium Risk IPs: {risk_summary['MEDIUM']}\n")
    file.write(f"Low Risk IPs: {risk_summary['LOW']}\n")

    file.write("\n===== END OF REPORT =====\n")


print("\nDetailed security summary generated: security_summary.txt")
