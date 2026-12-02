# A December to Remember — briefing de implementação para Codex

## 1. Missão
Implemente no workspace atual um site estático completo, responsivo e funcional, pronto para publicar gratuitamente pelo GitHub Pages. O site é um presente de uma amiga para outra e apresenta uma viagem por Londrina (26 a 30/12/2026) e uma estadia em uma chácara (31/12/2026 a 02/01/2027). O resultado deve lembrar um diário de viagens, um álbum de recordações e um convite pessoal, não um site turístico, dashboard ou agenda de tarefas.

Execute a implementação nos arquivos do projeto; não se limite a explicar ou retornar trechos. Inspecione o workspace antes de editar e preserve arquivos não relacionados. Não faça commit, push, publicação ou ações externas sem autorização da usuária. Não utilize serviços pagos, credenciais ou APIs que exijam chave.

## 2. Identidade visual e direção de arte
- Romântico, delicado, feminino, fofo e elegante, inspirado em encadernações e papelaria do rococó francês. Use rococó com moderação para evitar poluição visual: ornamentos simétricos, arabescos, molduras finas, rosas botânicas, fitas de cetim, laços, rendas discretas, dourado envelhecido, textura de papel, cartões-postais, carimbos, colagens e fotografias estilo Polaroid.
- Paleta em CSS custom properties: `--paper: #FBF6ED`, `--blush: #EED7DF`, `--rose: #C18A9E`, `--lavender: #DCD4E9`, `--sage: #A4B39A`, `--gold: #B69A68`, `--ink: #60484C`. Para texto secundário e botões, derive tons mais escuros quando necessário para contraste WCAG AA; não use dourado claro ou rosa claro para texto pequeno.
- Tipografia: Cormorant Garamond para títulos (serif), Pinyon Script para assinaturas e detalhes pontuais (cursiva), Libre Baskerville para textos corridos (serif). Use fallbacks locais Georgia/serif/cursive. Google Fonts é opcional; preferir arquivos WOFF2 devidamente licenciados quando fornecidos ou disponíveis, sem depender de download para funcionar; não redistribua fontes sem licença.
- Visual editorial: espaços generosos, hierarquia clara, linhas finas, papel creme, sombras suaves e discretas, assimetria leve de colagens sem prejudicar leitura. Evitar excesso de cards idênticos, cantos muito arredondados, cores saturadas, emojis em excesso, UI de SaaS, vidro/neon, gradientes chamativos, ornamentos que bloqueiem o conteúdo e ilustrações infantis.
- Capa: livro rosa antigo com cantos dourados, bordas ornamentadas, uma fita ou laço, título central, subtítulo, datas e botão “Abrir nosso diário”. Crie os ornamentos com SVGs próprios e CSS, sem depender de imagens externas. SVG decorativo deve ser aria-hidden.
- Após abrir: uma página contínua com seções e navegação por âncoras; em desktop, sugerir páginas duplas ou capítulos alternados; em celular, uma coluna com aparência de páginas de diário. Use um cabeçalho discreto/índice de capítulos. Não use layout que dependa de gesto de virar página. A animação de abrir a capa deve ser curta, opcional, não bloquear a navegação e respeitar prefers-reduced-motion. Sem áudio automático.
- Capa e textos com ar de presente personalizado. Títulos principais em inglês, conteúdo em português brasileiro. Não invente nome da amiga; use “amiga”, “nós duas” e textos editáveis.

## 3. Stack e arquitetura
HTML5 semântico, CSS3 e JavaScript puro (ES moderno), sem React, Vite, frameworks, dependências de runtime, backend, Supabase, autenticação, banco de dados, npm obrigatório ou build. A entrada deve ser `index.html` na raiz. Use caminhos relativos (`./assets/...`, `./css/...`, `./js/...`), inclusive imagens e favicon, pois GitHub Pages de projeto publica em `/<repositorio>/`. Não use rotas SPA, caminhos absolutos de raiz ou History API para navegação. Use scripts `defer` comuns; mantenha o conteúdo principal em HTML para funcionar mesmo sem JS. Estrutura recomendada:

```text
a-december-to-remember/
├── index.html
├── .nojekyll
├── .gitignore
├── README.md
├── css/
│   └── styles.css
├── js/
│   └── app.js
└── assets/
    ├── images/
    ├── illustrations/
    └── favicon.svg
```

Crie arquivos locais para SVGs decorativos originais; se não houver fotos reais fornecidas, use molduras com ilustrações/placeholder elegantes e rótulos honestos (não apresentar ilustrações como fotos reais do local). Não faça scraping, hotlink de imagens de terceiros, download de Pinterest/Instagram/Google Images ou uso de material sem autorização. Documente no README como trocar imagens por fotos próprias ou licenciadas, com créditos e alt. Priorize WebP/JPEG otimizados, lazy loading abaixo da dobra, dimensões explícitas. O primeiro carregamento deve ser bonito mesmo sem imagens externas. Não inclua mapa incorporado, trackers ou bibliotecas externas sem necessidade. Links externos, se houver, devem ser opcionais, verificados e abrir com rel=noopener noreferrer.

## 4. Conteúdo e experiência
Nunca mostre horários, tabela de horários, indicadores de atraso, obrigatoriedade, frases explicando que o roteiro é flexível, orçamento, valores, limites financeiros, telefone/endereço particular ou detalhes que identifiquem a chácara. A flexibilidade deve aparecer naturalmente pela escrita: “Uma tarde entre…”, “Que tal…”, “Um cantinho para…”, “Entre cafés, fotografias e…”. Evite instruções no imperativo no roteiro, metas de produtividade, datas para cumprir ou marcar como concluído em cada capítulo. Datas apenas como identificação dos capítulos. Não anuncie atrações como confirmadas quando dependem de funcionamento; use alternativas fluidas. Não mencionar o observatório. Não programar retorno para casa entre os passeios do mesmo dia.

### 4.1 Capa
Título: A December to Remember
Subtítulo: Eight days, two girls, countless memories.
Período: 26.12.2026 — 02.01.2027
Local: Londrina, Paraná
Botão: Abrir nosso diário
Pequena linha: “Uma coleção de momentos que ainda vamos viver.”

### 4.2 Carta de boas-vindas
Apresentar envelope decorativo e botão real “Abrir a carta” que expande a mensagem, com aria-expanded. Usar texto inicial totalmente editável, sem nome:

“Amiga,

Preparei este pequeno diário pensando nos dias que vamos passar juntas. Entre cafés, passeios, filmes, doces e conversas, espero que possamos colecionar muitos momentos que vamos querer recordar depois.

Que estes últimos dias do ano e os primeiros de 2027 sejam leves, divertidos e cheios de pequenas coisas bonitas. Mais do que conhecer lugares, quero aproveitar a sua companhia.

Com carinho, ♡”

### 4.3 Until we meet
Contagem regressiva em dias corridos de calendário até 26/12/2026, no fuso America/Sao_Paulo. Não mostrar horas, minutos ou segundos. Compare datas locais de calendário, evitando interpretar YYYY-MM-DD como UTC. Antes: “Faltam X dias para nossa aventura” (singular correto). Durante 26/12 a 02/01 inclusive: “Nossa aventura já começou!”; após: “Agora, ficam as nossas lembranças.” Nunca mostrar número negativo. Texto estático de fallback se JS falhar. Atualize quando a data mudar/aba recuperar foco.

### 4.4 Our little chapters
Dividir em duas partes: “Part I — Exploring Londrina” e “Part II — Our New Year's Retreat”. Cada capítulo deve ter número, data, título em inglês, uma frase poética curta, foto/ilustração editorial e texto em português, com momentos em prosa ou pequenas etiquetas não interativas. Sem caixas de seleção nos capítulos.

**Chapter 01 — 26 de dezembro, sábado — Welcome to Londrina**
“Um começo entre flores e novas memórias.” Recepção e descanso da viagem, almoço em família, passeio pelo Jardim Botânico de Londrina à tarde, caminhadas e fotografias entre o verde, jantar em família e uma noite de filme, brigadeiro e conversas. Detalhe: pequena surpresa de boas-vindas.

**Chapter 02 — 27 de dezembro, domingo — Into the green**
“Um pedacinho de natureza para respirar e guardar.” Almoço em família, passeio à tarde pelo Parque Arthur Thomas, trilhas e mirantes liberados, fotografias, uma receita de cookies ou brownies feita juntas e uma noite de filmes ou jogos. Não prometer acesso a trilhas específicas.

**Chapter 03 — 28 de dezembro, segunda-feira — Girls just wanna have fun**
“Uma tarde inteira para nossas pequenas extravagâncias.” Após o almoço, Catuaí Shopping, lojas de maquiagem, perfumes, roupas e acessórios, docinho, cinema com pipoca, comprinhas e jantar no shopping. Detalhe: escolher pequenos presentes-surpresa uma para a outra. Não exibir preços ou sessão de cinema específica.

**Chapter 04 — 29 de dezembro, terça-feira — Art, coffee & sweet memories**
“Entre histórias, arte e um pedacinho de bolo.” Após o almoço, passeio cultural pelo Centro Histórico, com o Museu Histórico ou Museu do Café/Sesc Cadeião Cultural quando houver visitação, Catedral Metropolitana, Calçadão e arquitetura da antiga estação ferroviária como alternativas externas; café da tarde na Cake by Mili; à noite, Painting Night com mini telas e troca de pinturas. Não indicar que museus estarão abertos. Se preferirem, Casa Paranaguá pode substituir parte da tarde cultural. Não invente horários ou informações operacionais.

**Chapter 05 — 30 de dezembro, quarta-feira — La vie en rose**
“Um dia tão doce quanto as lembranças que queremos guardar.” Após o almoço, café da tarde na Sur l'Amour Patisserie, caminhada e fotos junto ao Lago Igapó em trechos liberados, rodízio da Pizzano Premium, e, em casa, Girls' Night com pijamas, skincare, unhas, música, doces e Vision Board de 2027. Manter ordem Sur l'Amour → Lago Igapó → Pizzano; não inserir retornos intermediários.

**Chapter 06 — 31 de dezembro, quinta-feira — A night to remember**
“Uma despedida bonita para tudo o que 2026 nos trouxe.” Ida à chácara, almoço em família, descanso, piscina se disponível, jogos, preparar sobremesas e a ceia, fotografias com os looks da virada, ceia de Ano-Novo e celebração da chegada de 2027. Cartas para o futuro (abrir no próximo Ano-Novo). Não inserir hora da virada ou endereço da chácara.

**Chapter 07 — 1 de janeiro, sexta-feira — A slow beginning**
“Um novo ano começando com toda a calma do mundo.” Café da manhã especial, almoço em família, descanso, leitura, piscina se disponível, piquenique na chácara, pintura ou pulseiras da amizade, pôr do sol e cinema aconchegante (ao ar livre se houver estrutura, ou com notebook e almofadas).

**Chapter 08 — 2 de janeiro, sábado — Until our next adventure**
“Porque algumas memórias merecem durar para sempre.” Café da manhã, caminhadas e fotografias pela chácara, almoço em família, jogos, tempo livre, piscina se disponível, café da tarde, diário de memórias, fotos ao pôr do sol e uma última noite de filmes e conversas. Não afirmar que a amiga vai embora nessa data.

Dress codes são opcionais e não devem soar como exigências. Se incluir, apenas pequenas notas inspiracionais, não uma lista de roupas obrigatórias. Não repetir atividades em seções diferentes de forma excessiva.

### 4.5 Little adventures
Duas sugestões em cartões-postais: Garden Café, dentro da floricultura Garden King (possível visita sábado, se a chegada e funcionamento permitirem); café da Casa Paranaguá (alternativa para terça-feira). Não inventar horários, preços, disponibilidade. Não adicionar passeio obrigatório. Pode mencionar “um café entre flores” e “um cantinho de café e achadinhos”.

### 4.6 Our little bucket list
Checklist interativa independente dos capítulos, sem pontuação, porcentagens, metas ou prazo. Título e introdução afetiva, por exemplo “Pequenos momentos para guardar no coração”. Permitir marcar/desmarcar com checkboxes HTML acessíveis. Guardar somente IDs dos itens marcados em localStorage com chave versionada, por exemplo `december2026.bucket.v1`; em caso de indisponibilidade, manter estado em memória. Não compartilhar dados entre dispositivos. Botão discreto para limpar marcações, com confirmação. Itens (agrupar em listas, com nomes em inglês e texto em português):
- Creative moments: pintar mini telas ou ecobags; fazer pulseiras da amizade; decorar capinhas; montar um scrapbook; ensaio fotográfico na natureza.
- Cozy moments: maratona de filmes; leitura ao ar livre; preparar panquecas; noite de autocuidado; playlist da viagem.
- Little adventures: piquenique; observar as estrelas; assistir ao nascer ou pôr do sol; Uno/jogos de tabuleiro; preparar uma sobremesa.
- New year traditions: cartas para o futuro; Vision Board 2027; retrospectiva de 2026; lista de sonhos juntas; vídeo para recordar no próximo Ano-Novo.

### 4.7 Packing list
Checklist curta com estados separados (`december2026.packing.v1`): roupas leves e confortáveis, tênis, look de Ano-Novo, pijama, roupa de banho se houver piscina, protetor solar e repelente, itens de higiene/skincare, carregador, garrafinha de água, livro/jogos, câmera/celular. Não pedir dados pessoais. Salvar localmente e oferecer reset confirmado. Não exibir progresso obrigatório.

### 4.8 Making memories
Álbum visual com oito molduras para os capítulos, com legendas afetivas (por exemplo “Nosso primeiro dia”, “Entre flores e doces”, “Um novo ano juntas”). Na versão inicial, criar espaços vazios ornamentados, preparados para receber fotos próprias autorizadas depois. Implementar opcionalmente seleção local de imagem via input file para pré-visualização somente durante a sessão (URL.createObjectURL, liberar ao trocar/remover); botão remover, sem envio de arquivos e sem promessa de sincronização ou armazenamento permanente. Explicar de forma discreta se a seleção não é persistente. Não armazenar imagens pessoais no localStorage, não enviar a serviços externos. Se quiser fotos compartilhadas no futuro, trocar os arquivos no repositório manualmente com autorização das pessoas retratadas e republicar. Não publicar dados privados.

### 4.9 Encerramento
“Until our next adventure” e “The best part of this trip is sharing it with you. ♡” com ornamentação final e link para voltar à capa. Não adicionar redes sociais, formulário de contato ou publicidade.

## 5. Requisitos de experiência, qualidade e privacidade
- Mobile-first; conferir 320, 375/390, 768, 1024 e 1440 px. Sem rolagem horizontal e sem conteúdo cortado. Desktop deve ser editorial, não uma simples coluna de cards esticados. Menu acessível e navegação por teclado, alvos de toque ~44px, foco visível, ordem semântica de headings, contraste AA, alt para imagens relevantes. Âncoras não escondidas atrás de cabeçalho fixo.
- Animações leves de entrada, carta e capa; desligar transições e scroll suave em prefers-reduced-motion. Evitar flashes e efeitos pesados. Conteúdo acessível mesmo se animação ou JavaScript falhar. Não esconder tudo com CSS antes de JS inicializar.
- Nenhuma conta ou login, cookies de rastreamento, analytics, formulários enviados ao servidor, chaves secretas ou dependências pagas. O site será público; `noindex`/`nofollow` podem ser adicionados como pedido aos buscadores, mas não são proteção de acesso. Não incluir nomes completos, endereço, localização detalhada da chácara, horários reais, dados de viagem privada adicionais ou arquivos pessoais no git. O título e datas fornecidos são conteúdo previsto, mas lembrar a usuária que o site ficará público antes do deploy.
- Checklist com localStorage tolerante a bloqueios, dados inválidos e estado corrompido, sem registrar informações sensíveis. Estados separados entre as duas listas. Não usar innerHTML com conteúdo do usuário. Para fotos locais, limitar tipos aceitos a JPEG/PNG/WebP e tamanho razoável; mostrar mensagem caso inválido; revogar URLs temporárias. Não prometer persistência de fotos locais.
- Metadados: idioma pt-BR, viewport, title, description genérica (sem informações privadas adicionais), theme-color, favicon próprio. README com comandos para rodar localmente, árvore de arquivos, edição da carta, imagens e capítulos, funcionamento local da checklist, privacidade e publicação GitHub Pages via main / (root).
- Criar `.nojekyll` vazio na raiz. `.gitignore` deve excluir arquivos temporários do editor/sistema e arquivos .env, sem ignorar assets necessários.

## 6. Entrega e validação
1. Inspecione o workspace e implemente os arquivos completos. Faça uma primeira versão de alta qualidade visual sem depender de fotos que ainda não existem.
2. Sirva localmente com `python -m http.server 8000` (Windows: `py -m http.server 8000`) ou outro servidor estático disponível. Não instale dependências sem necessidade.
3. Verifique se o HTML/CSS/JS é válido, os assets existem, os links/âncoras funcionam, o console não tem erros e o site funciona com base em subdiretório `/a-december-to-remember/`. Teste as datas antes, durante e depois da viagem, o comportamento de localStorage, teclado, carta, capa, imagens e layouts responsivos. Se navegador ou ferramenta de testes não estiver disponível, faça as verificações possíveis e informe o que não foi testado, sem afirmar que foi.
4. Confirme que todos os oito capítulos, as duas cafeterias opcionais, os dois checklists, a carta, a contagem regressiva e o álbum estão presentes; nenhuma hora ou preço visível, nenhuma menção ao observatório, nenhum dado financeiro, nenhum backend e nenhum caminho absoluto indevido.
5. Ao concluir, informe o que criou, como abrir no navegador, quais arquivos posso editar, como substituir imagens e quaisquer limitações/testes pendentes. Não publique automaticamente. Não solicite esclarecimentos para decisões cosméticas: use as diretrizes e faça escolhas coerentes. Se alguma funcionalidade opcional não puder ser realizada, preserve a versão estática utilizável e documente a limitação.
