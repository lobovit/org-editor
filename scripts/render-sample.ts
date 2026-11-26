import { renderOrg } from '../src/org/index';

const sample = `#+TITLE: org-editor demo
#+OPTIONS: toc:nil

* TODO First headline :work:
:PROPERTIES:
:CUSTOM_ID: first
:END:
This is a paragraph with *bold*, /italic/, _underline_, +strike+, ~code~ and =verbatim= text.
Also a link to [[https://orgmode.org][Org mode]] and an auto link https://example.com.

** DONE A child [2/3] :home:
- [ ] unchecked item
- [X] checked item
- term :: description

1. first
2. second
   - nested

*** TODO A deep headline
#+BEGIN_SRC javascript
const x = 1;
console.log(x);
#+END_SRC

#+BEGIN_QUOTE
To be or not to be.
#+END_QUOTE

| Name | Qty |
|------+-----|
| Foo  |   1 |
| Bar  |   2 |

| <l> | <r> |
| a   |   1 |

-----

A footnote[fn:1] and an inline one[fn:: inline definition].

[fn:1] The footnote text.

: fixed width example
: second line

#+BEGIN_EXAMPLE
* not a headline
#+END_EXAMPLE

Sub_{script} and super^{script} and a timestamp <2024-01-06 Sat 18:00>.
`;

const { html, doc } = renderOrg(sample, { includeToc: false });
console.log('--- PARSE ERROR ---');
console.log(doc.error);
console.log('--- OUTLINE COUNT ---');
console.log(doc.outline.count);
console.log('--- BUFFER SETTINGS ---');
console.log(doc.bufferSettings);
console.log('--- HTML ---');
console.log(html);
