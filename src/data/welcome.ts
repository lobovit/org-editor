export const welcomeEn = `#+TITLE: Welcome to org-editor
#+AUTHOR: org-editor
#+OPTIONS: toc:nil

* Introduction :welcome:
  :PROPERTIES:
  :CUSTOM_ID: welcome
  :END:

org-editor is an [[https://orgmode.org][Org-mode]] editor inspired by [[https://stackedit.io][StackEdit]]. It runs entirely in your browser and saves your files locally, for free and *offline*.

Edit this document as you like: the right panel updates live.

** Main features
- Org-mode writing with *bold*, /italic/, _underline_, +strike+, ~code~ and =verbatim=.
- Live preview with headings, lists, tables, code blocks and footnotes.
- File manager with automatic saving in the browser.
- Export to *HTML* and to *Org* (.org file).
- Side outline (TOC) generated automatically.
- Light/dark theme, focus mode and scroll sync.

** Tasks and lists
- [X] Open org-editor
- [X] Edit this file
- [ ] Create a new file from the explorer
- [ ] Export the result to HTML

1. Ordered lists
2. work too
   - with nested items
   - and bullets

- Term :: A descriptive list associates terms with definitions.

** Tables

| Feature   | Shortcut | Ready |
|-----------+----------+-------|
| Bold      | Ctrl+B   | yes   |
| Italic    | Ctrl+I   | yes   |
| Link      | Ctrl+K   | yes   |
| Search    | Ctrl+F   | yes   |

** Code blocks

#+BEGIN_SRC typescript
interface File {
  id: string;
  name: string;
  content: string;
}

const greet = (file: File): string => 'Editing ' + file.name;
#+END_SRC

#+BEGIN_QUOTE
“Simplicity is the ultimate sophistication.”
— Leonardo da Vinci
#+END_QUOTE

** Links, dates and notes
See the [[https://orgmode.org/manual/][Org-mode manual]] or visit https://orgmode.org directly.
An example date: <2024-01-06 Sat 18:00>. A progress indicator: [2/3].

Footnotes are supported too[fn:1], including inline[fn:: like this one].

[fn:1] Footnote text.

** Tip
Use the toolbar at the top to format text. Open the *explorer* (folder icon) to manage files and the *menu* (gear icon) for settings, outline and export.

#+BEGIN_EXAMPLE
* This is not a heading, it is a literal example
  : this is literal too
#+END_EXAMPLE
`;

export const welcomePt = `#+TITLE: Bem-vindo ao org-editor
#+AUTHOR: org-editor
#+OPTIONS: toc:nil

* Introdução :welcome:
  :PROPERTIES:
  :CUSTOM_ID: welcome
  :END:

org-editor é um editor de [[https://orgmode.org][Org-mode]] inspirado no [[https://stackedit.io][StackEdit]]. Ele roda inteiramente no seu navegador e salva seus arquivos localmente, de graça e *offline*.

Edite este documento à vontade: o painel da direita é atualizado em tempo real.

** Recursos principais
- Escrita em Org-mode com *negrito*, /itálico/, _sublinhado_, +riscado+, ~código~ e =verbatim=.
- Visualização ao vivo com cabeçalhos, listas, tabelas, blocos de código e notas de rodapé.
- Gerenciador de arquivos com salvamento automático no navegador.
- Exportação para *HTML* e para *Org* (arquivo .org).
- Índice (TOC) lateral gerado automaticamente.
- Tema claro e escuro, modo foco e sincronização de rolagem.

** Tarefas e listas
- [X] Abrir o org-editor
- [X] Editar este arquivo
- [ ] Criar um novo arquivo no explorador
- [ ] Exportar o resultado para HTML

1. Listas ordenadas
2. também funcionam
   - com itens aninhados
   - e marcadores

- Termo :: Uma lista descritiva associa termos a definições.

** Tabelas

| Recurso        | Atalho   | Pronto |
|----------------+----------+--------|
| Negrito        | Ctrl+B   | sim    |
| Itálico        | Ctrl+I   | sim    |
| Link           | Ctrl+K   | sim    |
| Buscar         | Ctrl+F   | sim    |

** Blocos de código

#+BEGIN_SRC typescript
interface File {
  id: string;
  name: string;
  content: string;
}

const greet = (file: File): string => 'Editando ' + file.name;
#+END_SRC

#+BEGIN_QUOTE
“A simplicidade é o último grau de sofisticação.”
— Leonardo da Vinci
#+END_QUOTE

** Links, datas e notas
Veja a [[https://orgmode.org/manual/][documentação do Org-mode]] ou acesse https://orgmode.org diretamente.
Uma data de exemplo: <2024-01-06 Sat 18:00>. Um índice de progresso: [2/3].

Notas de rodapé também são suportadas[fn:1], inclusive inline[fn:: assim como esta].

[fn:1] Texto da nota de rodapé.

** Dica
Use a barra de ferramentas no topo para formatar o texto. Abra o *explorador* (ícone de pasta) para gerenciar arquivos e o *menu* (ícone de engrenagem) para configurações, índice e exportação.

#+BEGIN_EXAMPLE
* Isto não é um cabeçalho, é um exemplo literal
  : isto também é literal
#+END_EXAMPLE
`;
