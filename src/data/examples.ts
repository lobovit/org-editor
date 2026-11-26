import type { MessageKey } from '../i18n';

export interface OrgExample {
  id: string;
  icon: string;
  titleKey: MessageKey;
  descriptionKey: MessageKey;
  fileName: string;
  content: string;
}

export const orgExamples: OrgExample[] = [
  {
    id: 'cv',
    icon: 'file',
    titleKey: 'example.cv.title',
    descriptionKey: 'example.cv.desc',
    fileName: 'Resume example.org',
    content: String.raw`#+TITLE: Jordan Avery
#+AUTHOR: Jordan Avery
#+EMAIL: jordan.avery@example.com
#+LANGUAGE: en
#+OPTIONS: toc:nil num:nil

#+LATEX_CLASS: moderncv
#+LATEX_CLASS_OPTIONS: [11pt,a4paper,sans]
#+LATEX_HEADER: \moderncvstyle{banking}
#+LATEX_HEADER: \moderncvcolor{blue}
#+LATEX_HEADER: \phone[mobile]{+1 (555) 010-2030}
#+LATEX_HEADER: \email{jordan.avery@example.com}
#+LATEX_HEADER: \homepage{example.com}
#+LATEX_HEADER: \social[linkedin]{jordan-avery}
#+LATEX_HEADER: \address{Seattle, Washington, USA}

* Summary
  Software engineer with 8+ years of experience building reliable
  distributed systems, developer tooling and cloud infrastructure.

* Experience

** NORTHWIND LABS · Staff Software Engineer          Mar 2022 – Present
   - Led the design of a multi-region event pipeline.
   - Built internal developer tooling that reduced deploy time by 70%.
   - Mentored engineers and drove reliability reviews.

** NORTHWIND LABS · Site Reliability Engineer        Mar 2020 – Feb 2022
   - Operated Kubernetes clusters and infrastructure as code on AWS.
   - Designed observability with Prometheus and Grafana.
   - Automated CI/CD and incident response runbooks.

** BLUE RIVER · DevOps Engineer                      Jan 2016 – Feb 2020
   - Introduced infrastructure as code and reproducible environments.
   - Built a highly available bare-metal Kubernetes platform.

* Education

** UNIVERSITY OF WASHINGTON — B.S. Computer Science   Sep 2012 – Jun 2016
   Graduated with honors.

* Skills

** Infrastructure and cloud
   AWS · Kubernetes · Terraform · Docker · Linux

** Languages and tooling
   Go · Python · TypeScript · PostgreSQL · GitLab CI

* Languages
  English (Native) · Portuguese (Intermediate)
`,
  },
  {
    id: 'tables',
    icon: 'table',
    titleKey: 'example.tables.title',
    descriptionKey: 'example.tables.desc',
    fileName: 'Tables example.org',
    content: String.raw`#+TITLE: Tables
#+OPTIONS: toc:nil

* Basic table
| Name | Role             | Score |
|------+------------------+-------|
| Ada  | Mathematician    |    98 |
| Lin  | Systems engineer |    91 |

* Alignment
| <l>   | <c>    | <r>   |
|-------+--------+-------|
| Left  | Center | Right |
| A     | B      | C     |

* Numeric columns
| Item     | Qty | Price |
|----------+-----+-------|
| Notebook |   2 | 12.50 |
| Pen      |  10 |  1.20 |

* Caption and attributes
#+CAPTION: Quarterly revenue
#+ATTR_HTML: :class revenue-table
| Quarter | Revenue |
|---------+---------|
| Q1      |   12000 |
| Q2      |   13500 |

* Formulas
#+BEGIN_EXAMPLE
| Item | Qty | Price | Total |
|------+-----+-------+-------|
| Pen  |   2 |  1.20 |       |
#+TBLFM: $4=$2*$3
#+END_EXAMPLE
`,
  },
  {
    id: 'lists',
    icon: 'toc',
    titleKey: 'example.lists.title',
    descriptionKey: 'example.lists.desc',
    fileName: 'Lists example.org',
    content: String.raw`#+TITLE: Lists
#+OPTIONS: toc:nil

* Unordered
- Apples
- Oranges
  - Blood orange
  - Navel
- Bananas

* Ordered
1. First
2. Second
   1. Nested
   2. Nested
3. Third

* Checklists
- [ ] Draft
- [X] Review
- [-] In progress

* Descriptive
- Org-mode :: Plain-text system for notes, planning and authoring.
- Markdown :: Lightweight markup language.
- LaTeX :: Typesetting system.

* Mixed
- A bullet with a paragraph.

  A second paragraph inside the item.

- Another bullet.
`,
  },
  {
    id: 'tasks',
    icon: 'check-square',
    titleKey: 'example.tasks.title',
    descriptionKey: 'example.tasks.desc',
    fileName: 'Tasks example.org',
    content: String.raw`#+TITLE: Tasks and projects
#+TODO: TODO NEXT WAITING | DONE CANCELLED
#+OPTIONS: toc:nil

* TODO Website redesign :work:design:
  :PROPERTIES:
  :CUSTOM_ID: website
  :OWNER: Jordan
  :END:

** NEXT Collect requirements
** NEXT Create wireframes
** WAITING Copy review
** DONE Kickoff

* TODO Personal :home:
- [ ] Book dentist
- [X] Renew passport
- [ ] Plan weekend

* Progress [1/3]
- [X] Write the spec
- [ ] Build the prototype
- [ ] Ship the release
`,
  },
  {
    id: 'notes',
    icon: 'book',
    titleKey: 'example.notes.title',
    descriptionKey: 'example.notes.desc',
    fileName: 'Reading notes.org',
    content: String.raw`#+TITLE: Reading notes
#+OPTIONS: toc:nil

* Structure and Interpretation of Computer Programs :books:
  :PROPERTIES:
  :CUSTOM_ID: sicp
  :AUTHOR: Abelson and Sussman
  :STATUS: reading
  :END:

** Summary
A foundational text on programming and abstraction.

** Key ideas
- Programs are data.
- Recursion and iteration.
- Modularity and streams.

** Quote
#+BEGIN_QUOTE
A computer language is not just a way of getting a computer to perform operations.
#+END_QUOTE

** Links
- [[https://mitpress.mit.edu/sites/default/files/sicp/index.html][Official book site]]
- [[https://ocw.mit.edu/][MIT OpenCourseWare]]

** Notes
The book pairs well with the recorded lectures.[fn:lectures]

[fn:lectures] Recorded lectures are available online.

* Other notes
See [[#sicp][SICP]] for the reading notes.
`,
  },
  {
    id: 'code',
    icon: 'code',
    titleKey: 'example.code.title',
    descriptionKey: 'example.code.desc',
    fileName: 'Code and data.org',
    content: String.raw`#+TITLE: Code and data
#+OPTIONS: toc:nil

* Python
#+BEGIN_SRC python :results output
def fib(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

print(list(fib(10)))
#+END_SRC

#+RESULTS:
: [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]

* JavaScript
#+BEGIN_SRC javascript
const sum = (values) => values.reduce((total, value) => total + value, 0);
console.log(sum([1, 2, 3, 4]));
#+END_SRC

* Shell
#+BEGIN_SRC bash
find . -name '*.org' -print
#+END_SRC

* Literal text
#+BEGIN_EXAMPLE
This text is not parsed.
* not a heading
#+END_EXAMPLE

* Quote
#+BEGIN_QUOTE
Programs must be written for people to read.
#+END_QUOTE
`,
  },
  {
    id: 'meeting',
    icon: 'calendar',
    titleKey: 'example.meeting.title',
    descriptionKey: 'example.meeting.desc',
    fileName: 'Meeting notes.org',
    content: String.raw`#+TITLE: Meeting notes
#+OPTIONS: toc:nil

* Weekly sync :meeting:
  :PROPERTIES:
  :DATE: <2026-11-26 Thu 10:00>
  :ATTENDEES: Jordan, Sam, Alex
  :END:

** Agenda
1. Roadmap
2. Reliability review
3. Open questions

** Decisions
- Ship the new export pipeline next week.
- Keep the legacy renderer behind a flag.

** Action items
- [ ] Jordan: update the roadmap document.
- [ ] Sam: review the incident report.
- [X] Alex: share the benchmark results.

** Notes
The team agreed on the scope. Next sync on <2026-12-03 Thu 10:00>.
`,
  },
  {
    id: 'article',
    icon: 'pencil',
    titleKey: 'example.article.title',
    descriptionKey: 'example.article.desc',
    fileName: 'Article draft.org',
    content: String.raw`#+TITLE: The Case for Plain Text
#+AUTHOR: Jordan Avery
#+OPTIONS: toc:t

* Abstract
Plain text outlives tools. This article argues for durable formats
and shows a practical writing workflow.

* Introduction
We write to think, and the format we choose shapes how we think.

* Why plain text
** Portability
Plain text runs anywhere: editors, phones, terminals and version control.

** Longevity
A file written today remains readable decades from now.

** Tooling
Text composes with grep, Git, scripts and static site generators.

* A practical workflow
1. Capture ideas in a daily note.
2. Organize notes into outlines.
3. Publish with an export pipeline.

* Quote
#+BEGIN_QUOTE
Programs must be written for people to read.
— Harold Abelson
#+END_QUOTE

* Conclusion
Choose formats that survive tool changes. See [[https://orgmode.org][Org mode]] for a starting point.

* References
- [[https://orgmode.org][Org mode]]
- [[https://www.gnu.org/software/emacs/][GNU Emacs]]
`,
  },
  {
    id: 'book',
    icon: 'book',
    titleKey: 'example.book.title',
    descriptionKey: 'example.book.desc',
    fileName: 'Book manuscript.org',
    content: String.raw`#+TITLE: The Quiet Cartographer
#+AUTHOR: Jordan Avery
#+DATE: 2026
#+LANGUAGE: en
#+OPTIONS: toc:t num:t
#+LATEX_CLASS: book
#+LATEX_CLASS_OPTIONS: [12pt,a4paper]
#+LATEX_HEADER: \usepackage{fancyhdr}
#+LATEX_HEADER: \pagestyle{fancy}
#+LATEX_HEADER: \fancyhf{}
#+LATEX_HEADER: \fancyfoot[C]{\thepage}
#+LATEX_HEADER: \renewcommand{\headrulewidth}{0pt}

# Front matter goes here: title page, copyright and dedication.
# Page numbers and page breaks are applied when exporting to PDF. In the
# browser, enable headers and footers in the print dialog.

#+TOC: headlines 2

* Part I — The Coast

** Chapter 1 — Low Tide
The morning arrived quietly over the harbor.[fn:harbor]

The map on the kitchen table showed a coastline that no longer existed.

-----

By noon the tide had turned, and the boats came back one by one.

#+HTML: <div style="page-break-before: always;"></div>

** Chapter 2 — The Map Room
The map room smelled of paper and salt.

* Part II — The Interior

** Chapter 3 — North
The road north was longer than the map promised.

#+HTML: <div style="page-break-before: always;"></div>

** Chapter 4 — The Quiet Cartographer
At the end of the road, the cartographer closed the book.

[fn:harbor] The harbor appears again in Chapter 3.
`,
  },
  {
    id: 'thesis',
    icon: 'file',
    titleKey: 'example.thesis.title',
    descriptionKey: 'example.thesis.desc',
    fileName: 'Thesis report.org',
    content: String.raw`#+TITLE: Adaptive Caching for Distributed Systems
#+AUTHOR: Jordan Avery
#+DATE: 2026
#+LANGUAGE: en
#+OPTIONS: toc:t num:t
#+LATEX_CLASS: report
#+LATEX_CLASS_OPTIONS: [12pt,a4paper]
#+LATEX_HEADER: \usepackage{fancyhdr}
#+LATEX_HEADER: \pagestyle{fancy}
#+LATEX_HEADER: \fancyhf{}
#+LATEX_HEADER: \fancyfoot[R]{\thepage}
#+LATEX_HEADER: \renewcommand{\headrulewidth}{0pt}

# Abstract and page numbering are common front-matter examples.
#+TOC: headlines 2

* Abstract
This report studies adaptive caching strategies for distributed systems.
We compare static and workload-aware eviction policies under read-heavy
and write-heavy traffic.

#+BEGIN_QUOTE
Keywords: distributed systems, caching, latency, eviction policies
#+END_QUOTE

#+HTML: <div style="page-break-before: always;"></div>

* Introduction
Caching reduces latency, but static policies often waste memory.[fn:cache]

* Background
** Cache coherence
Coherence protocols keep replicas consistent across nodes.

** Eviction policies
- LRU
- LFU
- ARC

* Method
We model request streams and measure hit ratio and tail latency.

* Results
#+CAPTION: Latency by workload
#+ATTR_HTML: :class results-table
| Workload | Baseline | Adaptive |
|----------+----------+----------|
| Read     |     12ms |      9ms |
| Write    |     18ms |     14ms |

* Discussion
Adaptive policies reduce tail latency under mixed workloads.

* Conclusion
Workload-aware caching is a practical improvement for read-heavy systems.

* References
- J. Avery. /Adaptive Caching/. 2026.
- A. Example. /Distributed Systems/. 2024.

* Appendix
Detailed derivations and additional measurements.

# Print page numbers with the PDF export dialog or a LaTeX pipeline.
#+HTML: <div style="page-break-before: always;"></div>

[fn:cache] See the Method section for the request-stream model.
`,
  },
  {
    id: 'diagrams',
    icon: 'diagram',
    titleKey: 'example.diagrams.title',
    descriptionKey: 'example.diagrams.desc',
    fileName: 'Diagrams.org',
    content: String.raw`#+TITLE: Diagrams with Mermaid
#+OPTIONS: toc:nil

Mermaid blocks render as SVG in the preview and in HTML/PDF exports.

* Flowchart
#+BEGIN_SRC mermaid
flowchart LR
  A[Idea] --> B{Ready?}
  B -- yes --> C[Write]
  B -- no --> D[Research]
  D --> B
#+END_SRC

* Sequence diagram
#+BEGIN_SRC mermaid
sequenceDiagram
  participant U as User
  participant A as API
  participant D as Database
  U->>A: Request profile
  A->>D: SELECT user
  D-->>A: Row
  A-->>U: JSON
#+END_SRC

* Class diagram (UML)
#+BEGIN_SRC mermaid
classDiagram
  class Document {
    +String title
    +render()
  }
  class OrgDocument {
    +parse()
  }
  Document <|-- OrgDocument
#+END_SRC

* State diagram
#+BEGIN_SRC mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Review
  Review --> Published
  Review --> Draft
  Published --> [*]
#+END_SRC

* ER diagram
#+BEGIN_SRC mermaid
erDiagram
  AUTHOR ||--o{ DOCUMENT : writes
  DOCUMENT ||--o{ TAG : has
#+END_SRC

* Gantt
#+BEGIN_SRC mermaid
gantt
  title Release plan
  dateFormat YYYY-MM-DD
  section Design
  Research :a1, 2026-01-05, 5d
  Prototype :a2, after a1, 7d
  section Build
  Implement :b1, after a2, 10d
  Test :b2, after b1, 5d
#+END_SRC

* Pie chart
#+BEGIN_SRC mermaid
pie title Time allocation
  "Writing" : 45
  "Research" : 25
  "Editing" : 20
  "Review" : 10
#+END_SRC
`,
  },
  {
    id: 'uml',
    icon: 'diagram',
    titleKey: 'example.uml.title',
    descriptionKey: 'example.uml.desc',
    fileName: 'UML diagrams.org',
    content: String.raw`#+TITLE: UML diagrams
#+OPTIONS: toc:nil

Mermaid covers use case, class, sequence, state and activity diagrams.

* Use case
#+BEGIN_SRC mermaid
flowchart LR
  Actor((User)) --> UC1[Create note]
  Actor --> UC2[Search notes]
  UC1 --> System[(org-editor)]
  UC2 --> System
#+END_SRC

* Class diagram
#+BEGIN_SRC mermaid
classDiagram
  class Document {
    +String title
    +List~String~ tags
    +render() String
  }
  class Headline {
    +int level
    +String status
  }
  class ListBlock {
    +String kind
    +addItem()
  }
  Document "1" *-- "many" Headline
  Document "1" *-- "many" ListBlock
#+END_SRC

* Sequence diagram
#+BEGIN_SRC mermaid
sequenceDiagram
  autonumber
  Client->>Editor: type text
  Editor->>Parser: parse(content)
  Parser-->>Editor: AST
  Editor->>Preview: render(html)
  Preview-->>Client: updated view
#+END_SRC

* State diagram
#+BEGIN_SRC mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Parsing: content changed
  Parsing --> Rendering
  Rendering --> Idle
#+END_SRC

* Activity diagram
#+BEGIN_SRC mermaid
flowchart TD
  Start([Start]) --> Load[Load workspace]
  Load --> Edit[Edit document]
  Edit --> Parse[Parse Org]
  Parse --> Preview[Render preview]
  Preview --> Save[Save locally]
  Save --> End([End])
#+END_SRC
`,
  },
];
