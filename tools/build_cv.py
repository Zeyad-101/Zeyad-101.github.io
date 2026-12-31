"""Run from the repository root with Python and ReportLab installed."""
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase.pdfmetrics import stringWidth

width, height = A4
left, right = 37, width - 37
pdf = Canvas("assets/Zeyad_Waled_CV.pdf", pagesize=A4, invariant=True)
pdf.setTitle("Zeyad Waled | Software Engineering and AI Automation")
pdf.setAuthor("Zeyad Waled")
ink, blue = "#172336", "#125677"
y = height - 46


def write(text, x=left, size=10.6, bold=False, color=ink, link=None):
    font = "Helvetica-Bold" if bold else "Helvetica"
    end = x + stringWidth(text, font, size)
    assert end <= right + 0.1, text
    pdf.setFont(font, size)
    pdf.setFillColor(blue if link else color)
    pdf.drawString(x, y, text)
    if link:
        pdf.linkURL(link, (x, y - 2, end, y + size))
    return end


def section(title):
    global y
    y -= 24
    write(title, size=12, bold=True, color=blue)
    pdf.setStrokeColor("#A4BCC8")
    pdf.setLineWidth(0.65)
    pdf.line(left, y - 4, right, y - 4)
    y -= 6


def heading(text, detail="", url=None):
    global y
    y -= 16
    end = write(text, size=10.6, bold=True)
    if detail:
        x = right - stringWidth(detail, "Helvetica", 9.7)
        assert x > end + 6, text
        write(detail, x, 9.7, link=url)


def line(text, bullet=False):
    global y
    x = left + (11 if bullet else 0)
    for i, part in enumerate(simpleSplit(text, "Helvetica", 10.6, right - x)):
        y -= 14
        if bullet and not i:
            write("-")
        write(part, x)


write("Zeyad Waled", size=23, bold=True)
y -= 18
write("Software Engineering and AI Automation", size=12, bold=True, color=blue)
y -= 16
x = write("Cairo, Egypt | ", size=9.3)
for label in ["zeyadwaled001@gmail.com", "github.com/Zeyad-101",
              "linkedin.com/in/zeyad-waled", "zeyad-101.github.io"]:
    url = ("mailto:" if "@" in label else "https://") + label
    x = write(label, x, 9.3, link=url)
    if label != "zeyad-101.github.io":
        x = write(" | ", x, 9.3)

section("Education")
heading("B.Eng. in Software Engineering | Egyptian Chinese University, Cairo", "Expected Jun 2029")
line("GPA 3.4/4.0 | Data Structures, Algorithms, Databases, Operating Systems, Computer Networks")

section("Experience")
heading("Software Operations Manager | NEO Medical Communications (part-time)", "Oct 2026 - Present")
line("Built 26 self-hosted n8n workflows to collect and score leads with the Claude API, designed for 20-30 leads per day at about $11 per month.", True)
line("Required Telegram approval before outreach and tracked leads in a Google Sheets CRM.", True)
line("Added a scheduled AI review to flag quality issues. The system includes over 100 JavaScript test files.", True)
heading("Software Engineer Intern | SYNK", "Aug 2026 - Sep 2026")
line("Built React and JavaScript features for a virtual events platform and ran automated and manual tests across devices before release.", True)
heading("Software Automation Specialist | Spinners Creative Agency, Dubai (remote)", "Jul 2024 - Jul 2025")
line("Cut client onboarding from two hours to 20 minutes with Python scripts for data validation and reporting.", True)
line("Saved clients over three hours a week by connecting Lemlist and Google Sheets through five n8n and Power Automate workflows.", True)

section("Projects")
heading("JobOps | TypeScript, Node.js, Cheerio, Vitest", "github.com/DaKheera47/job-ops", "https://github.com/DaKheera47/job-ops")
line("Contributed four merged pull requests to JobOps. Built WUZZUF and Khamsat scrapers, tested both parsers and integrated them into the Docker build.", True)
heading("Midan | Python, FastAPI, PostgreSQL, n8n", "github.com/Zeyad-101/new-cairo-viewing-desk", "https://github.com/Zeyad-101/new-cairo-viewing-desk")
line("Built a property viewing service that checks AI-extracted budgets against Arabic and English messages. Used database transactions to prevent double bookings.", True)
heading("Khatak | JavaScript, HTML, CSS", "khatak-two.vercel.app", "https://khatak-two.vercel.app/")
line("Built a bilingual Cairo Metro planner that uses shortest-path search across 84 stations to show routes, transfers and fares in English and Arabic, with right-to-left support.", True)
heading("AgencyFlow | Python, FastAPI, PostgreSQL, n8n", "github.com/Zeyad-101/agencyflow", "https://github.com/Zeyad-101/agencyflow")
line("Automated client intake and campaign reporting across five workflows. Replaying four weeks of simulated events produced no duplicate deliveries of the 12 weekly reports.", True)

section("Technical Skills")
line("Languages: TypeScript, JavaScript, Python, C++, C, SQL, HTML, CSS")
line("Frameworks and databases: React, Next.js, Node.js, FastAPI, PostgreSQL, SQLite, Supabase")
line("Automation and APIs: n8n, Power Automate, REST APIs, OAuth, Claude API, Telegram Bot API")
line("Developer tools: Git, Docker, Linux, CI/CD, Vitest, Vercel")

section("Awards and Leadership")
line("DIGITOPIA 2025 national finalist. Built a Unity VR application showcasing Egyptian antiquities.", True)
line("Vice Head of HR, IEEE ECU Student Branch (2025-2026). Built a scoring system for 150+ interviews and trained 50+ members.", True)
line("Participated in IEEEXtreme 20.0 and earned an ErrorCamp participation certificate in 2026.", True)
section("Languages")
line("Arabic (native), English (upper-intermediate, B2+)")
print("Bottom margin in points:", round(y))
assert y >= 30
pdf.save()
