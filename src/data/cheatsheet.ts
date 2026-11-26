export const cheatsheetEn = `#+TITLE: Org-mode cheat sheet
#+OPTIONS: toc:nil

* Headings
Use asterisks at the start of a line. =TODO=, priority =[#A]= and tags =:tag:= are recognized.

** TODO A level-2 heading with priority [#A] :example:
*** DONE A completed heading

* Emphasis
- *bold* /italic/ _underline_ +strike+
- ~code~ and =verbatim=
- subscript_{x} and superscript^{y}

* Lists
- unordered item
- [ ] pending task
- [X] completed task

1. ordered item
2. another item

- Term :: definition

* Links and images
- [[https://orgmode.org][Org mode]]
- https://example.com (automatic link)
- [[file:image.png]] (image)

* Tables
| Column | Value |
|--------+-------|
| A      |     1 |
| B      |     2 |

* Blocks
#+BEGIN_SRC python
def hello(name):
    return 'Hello, ' + name + '!'
#+END_SRC

#+BEGIN_QUOTE
Block quote.
#+END_QUOTE

#+BEGIN_EXAMPLE
literal text
#+END_EXAMPLE

* Horizontal rules
-----

* Footnotes
A note[fn:note]. Another inline[fn::inline definition].

[fn:note] Footnote contents.

* Timestamps and progress
- <2024-01-06 Sat>
- <2024-01-06 Sat 18:00 +1w>
- [1/2] and [50%]

* Comments and keywords
# This is a comment and does not appear in the preview.
#+TITLE: Keywords define document metadata.
`;

export const cheatsheetPt = `#+TITLE: Org-mode cheat sheet
#+OPTIONS: toc:nil

* Cabeçalhos
Use asteriscos no início da linha. =TODO=, prioridade =[#A]= e tags =:tag:= são reconhecidos.

** TODO Um cabeçalho de nível 2 com prioridade [#A] :exemplo:
*** DONE Um cabeçalho concluído

* Ênfase
- *negrito* /itálico/ _sublinhado_ +riscado+
- ~código~ e =verbatim=
- subscrito_{x} e sobrescrito^{y}

* Listas
- item não ordenado
- [ ] tarefa pendente
- [X] tarefa concluída

1. item ordenado
2. outro item

- Termo :: definição

* Links e imagens
- [[https://orgmode.org][Org mode]]
- https://example.com (link automático)
- [[file:imagem.png]] (imagem)

* Tabelas
| Coluna | Valor |
|--------+-------|
| A      |     1 |
| B      |     2 |

* Blocos
#+BEGIN_SRC python
def hello(name):
    return 'Olá, ' + name + '!'
#+END_SRC

#+BEGIN_QUOTE
Citação em bloco.
#+END_QUOTE

#+BEGIN_EXAMPLE
texto literal
#+END_EXAMPLE

* Linhas horizontais
-----

* Notas de rodapé
Uma nota[fn:nota]. Outra inline[fn::definição inline].

[fn:nota] Conteúdo da nota.

* Timestamps e progresso
- <2024-01-06 Sat>
- <2024-01-06 Sat 18:00 +1w>
- [1/2] e [50%]

* Comentários e palavras-chave
# Este é um comentário e não aparece na pré-visualização.
#+TITLE: As palavras-chave definem metadados do documento.
`;
