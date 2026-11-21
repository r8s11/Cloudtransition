"""Names recognized in legacy job readings; only explicit aliases merge demand."""

ALIASES = {
    "Entra ID": ("Azure AD", "Azure Active Directory", "Microsoft Entra ID"),
    "Intune": ("MS Intune", "Microsoft Intune"),
    "Microsoft 365": ("Office 365", "M365", "O365"),
    "Azure": ("Microsoft Azure",),
    "AWS": ("Amazon Web Services",),
    "Active Directory": ("Windows Active Directory",),
    "Configuration Manager": ("SCCM", "MECM", "Microsoft Configuration Manager", "ConfigMgr"),
    "Meraki": ("Cisco Meraki",),
    "Jamf": ("Jamf Pro",),
    "macOS": ("Mac OS", "OS X"),
    "Google Workspace": ("G Suite",),
    "Docker": ("Docker & Containerization",),
    "Terraform": ("Terraform / Infrastructure as Code",),
    "Kubernetes": ("K8s",),
    "AKS": ("Azure Kubernetes Service",),
    "CI/CD": ("continuous integration and delivery", "continuous integration and deployment"),
    "IT Support": ("IT Support Engineering",),
    "ITIL": (), "Okta": (), "Slack": (), "Zoom": (), "Zoom Rooms": (),
    "Teams": ("Microsoft Teams",), "Exchange Online": (), "SharePoint": (),
    "Exchange Server": (), "Windows": (), "Windows Server": (), "ChromeOS": (),
    "PowerShell": (), "Python": (), "Bash": (), "SQL": ("SQL (intermediate)",), "Git": (),
    "JavaScript": (), "Linux": (), "Linux Administration": (), "ServiceNow": (),
    "Autopilot": ("Windows Autopilot",), "Jira Service Management": (), "Jira": (),
    "Apple Business Manager": ("ABM",), "Citrix": (), "VMware": (), "1Password": (),
    "Conditional Access": (), "DNS": (), "DHCP": (), "TCP/IP": (), "VPN": (),
    "VLANs": ("VLAN",), "MFA": ("multifactor authentication", "multi-factor authentication"),
    "GitHub Actions": (), "Technical Writing": (), "Troubleshooting": ("Troubleshooting & Problem Solving",),
}

# Combined learning targets can guide either skill without merging their demand or experience.
TARGETS = {
    "ci/cd (github actions)": ("CI/CD", "GitHub Actions"),
    "kubernetes / aks": ("Kubernetes", "AKS"),
}
