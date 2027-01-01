"""Build the public CV by default. For a phone copy, set CV_PHONE and an external CV_OUTPUT."""
import os
import re
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase.pdfmetrics import stringWidth

width, height = A4
phone = os.environ.get("CV_PHONE", "").strip()
if phone and not re.fullmatch(r"[+][1-9][0-9]{7,14}", phone):
    raise SystemExit("Set CV_PHONE to the international number, including + and country code.")
repo = Path(__file__).resolve().parents[1]
output = Path(os.environ.get("CV_OUTPUT", repo / "assets/Zeyad_Waled_CV.pdf")).resolve()
if phone and output.is_relative_to(repo):
    raise SystemExit("A CV with a phone number requires CV_OUTPUT outside the public repository.")
left, right = 37, width - 37
pdf = Canvas(str(output), pagesize=A4, invariant=True)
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
    y -= 20
    write(title, size=12, bold=True, color=blue)
    pdf.setStrokeColor("#A4BCC8")
    pdf.setLineWidth(0.65)
    pdf.line(left, y - 4, right, y - 4)
    y -= 6


def heading(text, detail="", url=None):
    global y
    y -= 17
    end = write(text, size=10.6, bold=True)
    if detail:
        x = right - stringWidth(detail, "Helvetica", 9.7)
        assert x > end + 6, text
        write(detail, x, 9.7, link=url)


def line(text, bullet=False, indent=False):
    global y
    x = left + (11 if bullet or indent else 0)
    for i, part in enumerate(simpleSplit(text, "Helvetica", 10.6, right - x)):
        y -= 13.4
        if bullet and not i:
            write("-  " + part)
        else:
            write(part, x)


write("Zeyad Waled", size=23, bold=True)
y -= 18
write("Software Engineering and AI Automation", size=12, bold=True, color=blue)
y -= 16
x = write("Cairo, Egypt   |   ", size=10)
if phone:
    x = write(phone, x, 10, link="tel:" + phone)
    x = write("   |   ", x, 10)
write("zeyadwaled001@gmail.com", x, 10, link="mailto:zeyadwaled001@gmail.com")
y -= 14
x = left
for label in ["github.com/Zeyad-101", "linkedin.com/in/zeyad-waled", "zeyad-101.github.io"]:
    if x != left:
        x = write("   |   ", x, 10)
    x = write(label, x, 10, link="https://" + label)

section("Education")
heading("B.Eng. in Software Engineering | Egyptian Chinese University, Cairo", "Sep 2024 - Jun 2029 (expected)")
line("GPA 3.4/4.0 | Data Structures, Algorithms, OOP, Databases, Operating Systems, Computer Networks")
line("IEEEXtreme 20.0 ErrorCamp | IEEE ECU Student Branch | Certificate of Participation, 2026")

section("Experience")
heading("Software Operations Manager | NEO Medical Communications (part-time)", "Oct 2026 - Present")
line("Built 26 self-hosted n8n workflows that collect leads from four sources and score them with the Claude API. Designed for 20-30 leads per day at an estimated $11 per month.", True)
line("Logged leads in Google Sheets and required human approval in Telegram before sending outreach.", True)
heading("Software Engineer Intern | SYNK", "Aug 2026 - Sep 2026")
line("Built React features for a virtual events platform and ran manual and automated tests across devices.", True)
heading("Software Automation Specialist | Spinners Creative Agency, Dubai (remote)", "Jul 2024 - Jul 2025")
line("Cut onboarding time from 2 hours to 20 minutes by automating data validation and reporting in Python.", True)
line("Saved over 3 hours a week with five n8n and Power Automate workflows for Lemlist and Google Sheets.", True)

section("Projects")
heading("JobOps | TypeScript, Node.js, Cheerio, Vitest | May 2026", "github.com/DaKheera47/job-ops/pull/502", "https://github.com/DaKheera47/job-ops/pull/502")
line("Added WUZZUF and Khamsat scrapers and 12 tests in 4 merged pull requests. JobOps reports 800+ users and 4,000+ job searches across the platform.", True)
heading("Midan | Python, FastAPI, PostgreSQL, n8n | Dec 2026", "github.com/Zeyad-101/new-cairo-viewing-desk", "https://github.com/Zeyad-101/new-cairo-viewing-desk")
line("Built a property viewing service that checks AI-extracted budgets against Arabic and English messages. Used PostgreSQL transactions to prevent double bookings.", True)
line("Identified 26 of 34 qualified buyers with no false positives in 100 simulated Egyptian Arabic conversations.", True)
heading("Khatak | JavaScript, HTML, CSS | Sep 2026 - Dec 2026", "khatak-two.vercel.app", "https://khatak-two.vercel.app/")
line("Built a Cairo Metro planner that shows fares and transfers in Arabic and English across 84 stations. Used breadth-first search to minimize stops and tested all 3,486 station pairs in both directions.", True)
heading("AgencyFlow | Python, FastAPI, PostgreSQL, n8n | Dec 2026", "github.com/Zeyad-101/agencyflow", "https://github.com/Zeyad-101/agencyflow")
line("Automated client intake and campaign reporting with five workflows. Each of three local simulations completed 620 n8n executions, and replaying events produced no duplicate reports.", True)

section("Technical Skills")
line("Programming: Python, TypeScript, JavaScript, SQL, C++, C, HTML, CSS")
line("Frameworks and runtimes: React, Node.js, FastAPI, Next.js")
line("Databases and platforms: PostgreSQL, SQLite, Supabase")
line("Automation and APIs: n8n, Power Automate, REST APIs, OAuth, Claude API, Telegram Bot API")
line("Developer tools: Git, Docker, Linux, CI/CD, Vitest, Vercel")

section("Awards and Volunteering")
line("DIGITOPIA 2025 | National Finalist, Nov 2025. Built a Unity VR app for exploring Egyptian antiquities.", True)
heading("IEEE ECU Student Branch")
line("Technical Member (Oct 2026 - Present) | Technical coursework and competitions", True)
line("Vice Head of HR (Sep 2025 - Sep 2026) | Head of the Season (2025-2026)", True)
line("Built a Google Sheets scoring system for 150+ interviews and trained 50+ committee members.", indent=True)
line("Human Resources Specialist (Apr 2025 - Sep 2025) | Member of the Season (2024-2025)", True)
heading("Technical Instructor | ICPC ECU Community", "Oct 2026 - Present")
line("Prepare training materials, solve competitive programming problems and lead beginner sessions.", True)
section("Languages")
line("Arabic (native) | English (full professional proficiency)")
print("Bottom margin in points:", round(y))
assert y >= 30
pdf.save()
