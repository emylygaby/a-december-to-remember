# A December to Remember

Um diário de viagem e presente entre amigas, inspirado em livros de recordações e papelaria rococó francesa. HTML, CSS e JavaScript puro, sem build, conta, backend ou dependências de execução. O briefing original foi preservado.

## Abrir localmente

É possível abrir `index.html` diretamente no navegador. Para testar o armazenamento com uma origem consistente e reproduzir a publicação, prefira um servidor estático na raiz do projeto:

```powershell
py -m http.server 8000
```

Em computadores com Python disponível como `python`, use `python -m http.server 8000`. Como alternativa sem instalar pacotes, se você já tem Node.js:

```powershell
node scripts/serve.mjs
```

Abra **http://127.0.0.1:8000**. Encerre o servidor com `Ctrl+C`. O servidor opcional em Node também oferece **http://127.0.0.1:8000/a-december-to-remember/** para conferir o caminho de um repositório do GitHub Pages. Ele serve os mesmos arquivos e não faz parte do funcionamento do site publicado.

## Estrutura

```text
index.html                     capa, carta, oito dias, listas e álbum
.nojekyll                      publicação estática sem Jekyll
.gitignore                     exclusões de arquivos locais e temporários
BRIEFING_CODEX_DECEMBER_TO_REMEMBER.md
README.md
css/
  styles.css                   identidade visual, composição e responsividade
js/
  calendar.js                  cálculo de dias no fuso America/Sao_Paulo
  app.js                       carta, navegação, listas e fotos da sessão
assets/
  favicon.svg                  ícone original do livro
  CREDITS.md                   procedência dos desenhos e fontes
  fonts/                       cinco WOFF2 e três licenças OFL
  illustrations/               arabescos, rosas, laço, mala e oito cenas originais
  images/                      espaço para futuras fotos autorizadas
scripts/
  serve.mjs                    prévia local opcional, sem pacotes
tests/
  verify.mjs                   validações estáticas, datas e navegador
  responsive.mjs               revisão de layout, toque e texto ampliado
  browser.mjs                  navegador local isolado para essa revisão
```

## Personalizar o presente

- **Carta:** edite os parágrafos dentro de `#letter-content` em `index.html`. Não é preciso alterar JavaScript.
- **Capítulos:** edite os artigos `#chapter-01` a `#chapter-07`, incluindo frases, datas, textos e legendas. Os dias 7 e 8 estão reunidos no último artigo, com as duas datas e o índice “07–08”. O ID `#chapter-08` é um atalho para esse mesmo capítulo, para preservar links antigos. Os oito espaços do álbum continuam separados por dia. Preserve IDs usados pelos links do índice. O conteúdo está em HTML e continua legível sem JavaScript.
- **Paleta e fontes:** as variáveis estão no início de `css/styles.css`. As famílias do briefing são locais, com fallback Georgia/serif/cursive. Não há chamadas ao Google Fonts na visita.
- **Listas:** textos e IDs estão nos `input value` dos blocos `data-checklist`. Use IDs únicos dentro de cada lista. Se mudar o significado dos itens, altere a versão da respectiva chave `data-storage-key` para evitar reaproveitar marcações antigas.

A revisão de conteúdo personalizou a carta para Mari, com assinatura de Emy, e manteve o tom informal dos capítulos, inclusive “vose”. A lista de desejos inclui desenhos com canetas ou lápis, cartinhas, presentes-surpresa, diário de viagem e brownie. Itens com significado novo receberam novos IDs; as marcações dos demais itens continuam válidas. A mala mantém dez itens, incluindo “Roupa de banho”, sem o item “Câmera ou celular”. O aviso introdutório sobre fotos foi removido; o funcionamento temporário da pré-visualização permanece descrito abaixo.

## Fotos: experimentar e guardar

O álbum começa com **oito molduras vazias**. O botão de cada moldura permite pré-visualizar JPEG, PNG ou WebP de até 10 MB. A imagem é validada também pelo decodificador do navegador. Você pode trocar ou remover a foto. As URLs temporárias são liberadas ao trocar, remover ou sair da página.

**As escolhas duram apenas até recarregar a página.** Nenhuma foto é enviada ou salva em `localStorage`. As fotos não aparecem em outro dispositivo. Navegadores sem suporte à pré-visualização continuam mostrando as molduras.

Para fotos permanentes, com autorização de quem aparece nelas:

1. Prepare versões WebP ou JPEG otimizadas; use nomes genéricos, como `dia-01.webp`, e remova metadados pessoais/localização.
2. Copie para `assets/images/`.
3. Na moldura correspondente em `index.html`, remova o bloco `data-placeholder` e os controles `.memory-controls`. Dentro de `.memory-window`, substitua o `img data-preview` oculto por uma imagem estática:

```html
<img src="./assets/images/dia-01.webp"
     alt="Descrição objetiva da lembrança fotografada"
     width="480" height="520" loading="lazy">
```

4. Remova o atributo `data-memory` dessa moldura: assim ela deixa de receber os controles de sessão. Em `styles.css`, o seletor `.memory-window > img` já mantém o enquadramento e a moldura conserva as cantoneiras douradas. A janela tem formato vertical 12:15, com uma altura mínima para manter as legendas dos espaços vazios legíveis nas telas pequenas; fotos são recortadas com `object-fit: cover`. Ajuste `object-position` se necessário para preservar os rostos. A janela mantém as mesmas dimensões ao escolher, trocar ou remover fotos.
5. Atualize a legenda, os avisos de sessão se todas as fotos forem permanentes e `assets/CREDITS.md` com os créditos/licença aplicáveis. Republique manualmente quando desejar.

Para substituir uma ilustração de capítulo, altere o `src` relativo da imagem dentro de `.chapter-art`, o texto `alt`, suas dimensões reais e o rótulo “ilustração” na legenda. As cenas atuais são desenhos imaginados; não são fotos ou reproduções exatas dos locais. Nenhuma imagem de terceiros foi usada.

A identidade visual usa folhas de acanto e arabescos em `rocaille-corner.svg` e `rocaille-flourish.svg`, rosas em traço de gravura em `botanical-rose.svg`, fitas em `silk-bow.svg`, camafeus e cantoneiras próprias. A textura `paper-grain.svg` simula fibras de papel, e `damask.svg` aparece discretamente na encadernação. São SVGs locais, sem dependências externas. O diário forma páginas contínuas com sulcos de encadernação no desktop; o álbum usa cantoneiras douradas sobre folhas de papel. No celular, os capítulos seguem em uma coluna e o álbum passa a uma moldura por linha nas telas mais estreitas.

## Funcionamento e privacidade

- A contagem compara dias de calendário de São Paulo. Antes da viagem, mostra os dias restantes; de 26/12/2026 a 02/01/2027, a mensagem da aventura; depois, a mensagem de lembranças. Não mostra números negativos nem relógio. Reavalia a data ao recuperar foco/visibilidade e periodicamente enquanto a página está aberta.
- As listas usam apenas arrays de IDs em `december2026.bucket.v1` e `december2026.packing.v1`. As chaves são separadas. Limpar uma lista exige confirmação e preserva a outra. Estado inválido é ignorado; armazenamento bloqueado mantém as marcações na página e muda o aviso. Não há sincronização entre dispositivos. Em modo privado, ao limpar os dados do navegador ou trocar de origem, as marcações podem desaparecer. Abrir como arquivo (`file:`) tem comportamento de armazenamento específico de cada navegador.
- A carta usa um botão com `aria-expanded`. Sem JavaScript, sua mensagem fica aberta; as âncoras e checkboxes nativos continuam funcionando. A pré-visualização de fotos e a persistência das listas dependem de JavaScript.
- Navegação por teclado, foco visível, menu nativo, confirmação em diálogo, alvos de toque e animações desativadas em `prefers-reduced-motion`.
- Todos os recursos são locais. Sem analytics, mapa incorporado, cookies de rastreamento, formulários de envio ou chamadas a APIs.
- **Ao publicar no GitHub Pages, o site ficará público.** `noindex, nofollow` pede aos buscadores que não o indexem, mas não restringe acesso. Revise carta, imagens e outros arquivos do repositório antes de publicar; não inclua informações pessoais adicionais. Não houve commit, push ou publicação automática.

## Publicação manual no GitHub Pages

Quando decidir publicar, coloque os arquivos no repositório desejado mantendo `index.html` na raiz. No GitHub, em **Settings → Pages → Build and deployment**, selecione **Deploy from a branch**, branch **main** e pasta **/ (root)**. Salve e aguarde o endereço informado pelo GitHub. A raiz ou um caminho `/<repositorio>/` funciona porque os recursos usam caminhos relativos e a navegação usa âncoras. Não é necessário executar build ou instalar pacotes.

## Verificações

Com Node.js moderno, execute:

```powershell
node tests/verify.mjs
node tests/verify.mjs --browser
node tests/responsive.mjs
node tests/responsive.mjs --capture
```

O primeiro comando verifica referências locais, âncoras, conteúdo obrigatório, quantidade de itens, sintaxe JavaScript, fontes e casos de calendário antes/durante/depois da viagem, inclusive perto da mudança de dia em São Paulo. O segundo acrescenta testes em Chromium/Chrome/Edge instalado, usando o protocolo nativo do navegador e sem pacotes. É necessário Node.js 22 ou superior para esse segundo comando. Para um navegador em outro caminho, defina `BROWSER_PATH`.

A suíte `responsive.mjs` também requer Node.js 22 ou superior e o navegador local. Ela verifica 320, 375, 390, 430, 768, 1024 e 1440 px, com emulação de toque nas telas menores: carta, índice, checklists, âncoras, proporção das imagens, estabilidade do álbum e separação dos controles de foto. Inclui orientação paisagem, troca entre mobile e desktop e ampliação do texto a 125%. `--capture` registra cada seção nas sete larguras em `test-results/responsive/`; o resultado dessa suíte fica em `test-results/responsive/report.json`.

Os testes de navegador usam perfis temporários isolados e servidores locais, encerrados ao terminar. As capturas ficam em `test-results/`, ignorado pelo Git. A validação de layout automatizada não substitui uma avaliação em aparelhos físicos ou com leitor de tela. Consulte `test-results/report.json` para o resultado dos testes gerais.

Na revisão mais recente, **51 verificações gerais e 90 verificações responsivas passaram em Chrome**, incluindo as larguras 320, 375, 390, 430, 768, 1024 e 1440 px, navegação com teclado e toque emulado, redução de movimento, contraste dos textos sobre as cores de fundo, estados das listas, arquivos de imagem inválidos ou grandes demais e funcionamento sem JavaScript. As capturas da capa, carta, capítulos, cartões-postais, listas, álbum e encerramento também foram revisadas visualmente. Foram corrigidos tamanhos de texto secundário, áreas de toque, alinhamento dos metadados, largura do contador no tablet, estabilidade das molduras ao receber fotos e navegação após redimensionar a tela. Não foram realizados testes em aparelhos físicos, Safari/Firefox ou leitores de tela, nem uma certificação formal por um validador HTML/WCAG.
