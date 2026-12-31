# RadioGrid

Ferramenta local para composição automática de painéis 2×2 de imagens de RM/TC
exportadas do Horos/OsiriX ou capturadas via screenshot no macOS.

O RadioGrid monitora pastas em background (ou recebe imagens por importação
manual), agrupa as imagens em uma fila e — a cada grupo de 4 — gera
automaticamente um painel composto 2×2 (640×500 px, formato WebRIS-safe, sem
distorção). Um dashboard
web local exibe o status em tempo real e permite configurar as pastas
monitoradas. O nome do paciente é opcional (fila padrão `SEM NOME` quando vazio).

**Privacidade:** tudo é processado localmente. O servidor escuta apenas em
`127.0.0.1` e nenhum dado sai da máquina.

## Requisitos

- Python 3
- **Pillow** para montar o painel 2×2 (`pip3 install pillow`). O lançador
  `RadioGrid.command` instala isso automaticamente.
- Funciona em **macOS** e **Linux**. Recursos nativos do macOS (notificações,
  "Abrir no Finder", seletores nativos) são opcionais — em Linux há stubs.

## Uso

### macOS — duplo-clique (recomendado)

Dê um **duplo-clique** em **`RadioGrid.command`** no Finder. Na primeira vez ele
prepara um ambiente isolado e instala o Pillow automaticamente; depois abre o
dashboard no navegador. (No primeiro uso, se o macOS bloquear, clique com o botão
direito > **Abrir**.)

### Linha de comando

```bash
python3 radiogrid.py               # porta 7842, abre o browser automaticamente
python3 radiogrid.py --port 8080   # porta customizada
python3 radiogrid.py --no-browser  # não abre o browser
```

O dashboard fica em `http://localhost:7842`. Na primeira execução são criados
`config.json` (pastas monitoradas, output, intervalo de polling), `state.json`
(filas e histórico) e a pasta de output.

## Versão web (sem instalar nada)

Para o fluxo **só arrastar/importar → montar o 2×2 → exportar** (sem
monitoramento de pastas e sem armazenar imagens), existe uma versão 100%
client-side em [`web/index.html`](web/index.html):

- Roda inteiramente **no navegador** — a composição 2×2 usa a **Canvas API**
  (mesma regra do app nativo: canvas 640×500, tiles de 320×250, fundo preto,
  cada imagem encaixada sem distorção e centralizada).
- **Privacidade:** as imagens **nunca saem do dispositivo** — não há servidor,
  banco de dados nem upload. Nada é persistido (fecha a aba, some tudo).
- Funciona em **macOS, Windows, Linux e celular**, sem Python e sem `pip`.

Uso: abra `web/index.html` com duplo-clique, ou publique no **GitHub Pages**.
O workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) publica
a pasta `web/` automaticamente — basta habilitar uma vez em
**Settings → Pages → Source = "GitHub Actions"**.

### Legenda por imagem

Cada imagem carregada tem um campo **"Legenda (opcional)"** logo abaixo do seu
tile, nos dois modos (Painel e Comparativo). Quando preenchido, o PNG gerado
desenha uma **faixa sólida sob aquela imagem** com o texto (ex.: `T2 FLAIR
axial`, `Fig. 1 — lesão frontal`); texto longo demais é truncado com `…`.

- O texto é **digitado** — não vem do Laudo-Guard, então nunca carrega dado de
  paciente por acidente. Como todo o resto da versão web, some ao fechar a aba.
- A faixa é **descontada da altura da célula**, nunca somada ao painel: o canvas
  final continua no tamanho do formato escolhido (o WebRIS-safe segue 640×500).
- Campo vazio = nenhuma faixa, layout idêntico ao de antes.
- Ao completar a 4ª imagem o painel é gerado sozinho (fluxo rápido de sempre) —
  clique em **"Reabrir"** na galeria para digitar as legendas e gerar de novo;
  as imagens-fonte, o enquadramento e as legendas já digitadas voltam intactos.
- A legenda geral (abaixo) nunca colide com estas: nos dois modos ela fica
  **abaixo das imagens**, e o que muda é quem cede o espaço.

### Previsão de onde as legendas vão cair

Antes de gerar, o editor mostra onde cada legenda vai parar no PNG:

- **Faixa fantasma no tile** — uma faixa no rodapé de cada imagem, ocupando a
  mesma fração da altura da célula que a legenda vai ocupar de verdade (muda
  junto com o formato exportado e com o layout 1×2/2×1). Com texto ela aparece
  cheia, com o próprio texto; vazia, vira só uma hachura tênue marcando o lugar.
- **Marcador da legenda geral** — mostra a faixa do paciente logo abaixo da
  grade, dizendo quem paga a conta em cada modo: *"na base"* (as imagens cedem
  30 px) ou *"faixa extra abaixo"* (o PNG cresce 30 px).
- **Prévia da saída** — ao lado do editor, o PNG que vai sair, composto pelo
  mesmo caminho do botão "Gerar" e apenas reduzido, com o tamanho real anunciado
  (ex.: `640×500`). É a previsão fiel: mostra recorte, ordem, as faixas por
  imagem e a faixa geral de uma vez, e acompanha o que você digita.
  Ela usa todo o espaço livre ao lado do editor (~570 px numa tela cheia) e,
  quando a janela é estreita demais, desce para a linha de baixo e cresce até o
  **1:1 com o PNG** — nunca é ampliada além disso, para não borrar.

### Integração com o Laudo-Guard

O RadioGrid não guarda dados de paciente. Quando a extensão **Laudo-Guard** está
instalada e há um exame aberto num RIS (ex.: WebRIS), a versão web publicada em
`https://raddevbr.github.io/RadioGrid/` recebe automaticamente o **ID do paciente
+ nome do exame** — o botão **"Puxar do Laudo-Guard"** força uma nova leitura. Com
isso:

- o **nome do arquivo** exportado sai como `ID_EXAME` (e `NOME_ID_EXAME` se o
  checkbox *"Incluir nome do paciente no arquivo"* estiver ligado);
- opcionalmente, o checkbox *"Imprimir legenda"* escreve `ID · Exame` (e o nome,
  se ligado) na imagem gerada, em duas posições possíveis:
  - **"na base"** — a faixa é **reservada dentro do painel**: o PNG mantém o
    tamanho do formato (640×500 no WebRIS) e as imagens cedem 30 px de altura;
  - **"faixa extra abaixo"** — a faixa é acrescentada embaixo: as imagens ficam
    em tamanho cheio e o PNG cresce 30 px (640×530).

  Nos dois casos ela é desenhada **abaixo** das imagens, então nunca cobre a
  legenda por imagem das células de baixo.

Ambos os checkboxes nascem **desligados** (privacidade) e a preferência é lembrada
no navegador. Sem a extensão, o campo de nome manual continua funcionando como
fallback. A ponte usa `window.postMessage`; abrir o `web/index.html` local
(`file://`) não recebe o contexto — use a publicação no GitHub Pages.

### A imagem é do paciente em edição? (Laudo-Guard 50.1.0+)

Com a extensão ativa, cada imagem carregada é conferida contra o **paciente** mostrado no
cartão do Laudo-Guard, e embaixo dela aparece *"✓ Deste paciente"*, *"⚠ É de outro
paciente"* ou *"Sem identificação"*. O AN não conta: a montagem pode juntar mais de um
exame do mesmo paciente. Com imagem de outro paciente na fila, o painel **não é gerado
sozinho** ao completar 4 imagens: é preciso clicar em **"Gerar painel"**.

- A origem vem do nome do arquivo, do que o Laudo-Guard e o Laudo-Guard-Plus geraram
  neste navegador e, nas versões que respondem, do visualizador Lynx.
- O painel gerado também é registrado, com a origem das imagens de dentro. Ao colá-lo no
  laudo, a extensão e o Plus sabem de quem ele é, mesmo sem o nome do arquivo.
- Para a extensão vão só a impressão digital dos pixels (SHA-256), o ID, o AN e o nome do
  exame. **A imagem não sai da página.**

### Trazer do Lynx (Laudo-Guard 54.0.0+)

No Lynx Viewer, o **Painel de imagens** guarda até 4 imagens. O botão **"Trazer do Lynx"**, ao lado
de "Escolher arquivos…", põe essas imagens aqui, separadas, cada uma com a legenda e o recorte que
tinha lá. Se com elas a fila chega a 4, o painel é gerado, como nas imagens arrastadas.

- Quem fala com o Lynx é a extensão, no próprio computador. Imagem que o DICOM diz ser de **outro
  paciente** não é entregue à página.
- No **Comparativo**, a imagem do exame do laudo vai para "Data atual" e a de outro exame do mesmo
  paciente, para "Data anterior". Sem o AN não dá para saber: elas são divididas entre os lados, com
  um aviso. O **⇄** no canto da imagem a passa para o outro lado. As datas continuam digitadas.
- Pedir de novo não repete a imagem que já está na fila.

## Formato WebRIS-safe

Os painéis são gerados num **canvas 640×500 px** (largura nativa da coluna)
pensado para ser **colado no editor de laudos do WebRIS** (Rede D'Or). Como já
sai na largura da coluna (~640 px), o WebRIS **não reescala** a imagem — sem
distorção e sem estourar a área de impressão — e ela é exibida como **640×500**.

Isso importa porque o WebRIS anexa um bloco de assinatura (~140 px) **fora** do
editor, e a imagem é um bloco indivisível: ela e a assinatura precisam caber
**juntas na mesma página**, senão a assinatura é empurrada sozinha para uma
página nova. Medindo o PDF real do laudo, o corpo útil vai de y≈301 px (1ª linha
de conteúdo, após o cabeçalho) a y≈900 px. Histórico das medições: um painel 8:7
renderizava 640×**560** (alto demais, empurrava a assinatura); um teste a 525 px
**coube**. Por isso a altura nativa **500 px** deixa margem segura.

> Por que 640 px nativo em vez de exportar a 2× (1280)? Porque o
> redimensionamento do WebRIS variou entre instâncias — em alguns o 1280 era
> reduzido a 640, em outros exibido a ~800 px (distorcendo e saindo da área de
> impressão). Mandando já em 640 px o WebRIS não reescala, e o resultado é
> previsível.

### Toggle de formato (versão web)

No topo do dashboard web há um seletor **"Formato exportado"** (botões menores
que Painel/Comparativo), válido tanto para o Painel quanto para o Comparativo:

- **WebRIS 640×500** (padrão) — largura nativa: o WebRIS não reescala, sem
  distorção, e a assinatura fica na mesma página. Recomendado.
- **Nítido 1280×840** — exporta a 2× (mais nítido). O WebRIS reduz para a largura
  da coluna; em instâncias que reduzem para 640 px, vira 640×420. Use **se o seu
  WebRIS reduz para 640**. Passa pela checagem `fitForWebRIS`.
- **Quadrado 600×600** — formato clássico (renderiza 600×600). Mais alto: **pode**
  empurrar a assinatura para outra página. Útil fora do WebRIS. Não é clampado.

A imagem única em proporção livre é sempre encaixada na caixa do formato
(`PANEL_W × PANEL_H`), então mesmo uma imagem "em pé" não estoura a altura.

## Arquitetura

```
RadioGrid.command # lançador de duplo-clique para macOS (prepara venv + Pillow)
radiogrid.py      # servidor HTTP + watcher (polling) + pipeline de painéis
index.html        # dashboard dark-mode clínico (servido pelo radiogrid.py)
macos_bridge.py   # isolamento de plataforma (Pillow + macOS real / stub Linux)
test_radiogrid.py # testes leves (unittest)
config.json       # criado automaticamente
state.json        # criado automaticamente
imports/          # imagens importadas manualmente
output/           # painéis gerados
```

### Camada macOS (`macos_bridge.py`)

Toda a lógica macOS-específica vive em `macos_bridge.py`, que **detecta o sistema
operacional em tempo de execução**:

- **Composição do painel:** feita com **Pillow** (multiplataforma, sem depender
  de `swiftc`/Xcode). Se o Pillow não estiver instalado, há fallback para a
  composição nativa via Swift no macOS e, por fim, um stub.
- **macOS (Darwin):** notificações via `osascript` (som "Glass"), "Abrir no
  Finder" via `open -R`, e seletores nativos de pasta/arquivo via `osascript`.
- **Linux / outros:** stubs seguros — notificações e Finder apenas imprimem no
  terminal; seletores nativos ficam indisponíveis (use o upload do navegador).

Assim o mesmo código roda sem alterações tanto no ambiente de desenvolvimento
Linux quanto no Mac do usuário final.

## Testes

```bash
python3 -m unittest test_radiogrid -v
node test_web.mjs                        # a versão web: de que lado entra cada imagem do Lynx, e o caminho do botão
```

## Como funciona

1. O watcher faz polling (`os.scandir`) nas pastas configuradas a cada N segundos.
2. Cada nova imagem PNG/JPG entra na fila padrão (`SEM NOME`) — sem OCR.
3. Eventos são enviados ao dashboard em tempo real via SSE.
4. Ao atingir 4 imagens: gera o painel 2×2 em `output/` (notifica no macOS + toast
   + som no dashboard) e zera a fila.
5. O histórico de painéis fica disponível no dashboard com thumbnail, "Abrir no
   Finder" e "Copiar para a área de transferência".

## Importação manual

Além do watcher automático, é possível importar imagens manualmente pela seção
**"Importar imagens"** do dashboard. O nome do paciente é **opcional** (vazio =
fila padrão `SEM NOME`):

- **Arraste e solte** imagens na área indicada, ou clique em **"Escolher
  arquivos…"** (funciona em qualquer navegador/SO); ou
- **"📁 Escolher (macOS)"** abre o seletor nativo de arquivos do Finder.

As imagens importadas são copiadas para `imports/` e entram direto na fila.
O painel é gerado automaticamente ao atingir 4 imagens, ou manualmente (com 1–4)
pelo botão **"Gerar agora (n/4)"** de cada fila.

## Reordenar e reeditar painéis

- **Reordenar na fila:** arraste as miniaturas dentro de uma fila ativa para
  definir a ordem do 2×2. O número em cada miniatura indica a posição
  (1 = cima-esquerda, 2 = cima-direita, 3 = baixo-esquerda, 4 = baixo-direita).
- **Reabrir um painel:** o botão **"Editar"** de um painel já gerado traz as
  imagens-fonte de volta para a fila. Assim você pode reordenar e gerar um
  **novo output** (`..._panel_2.png`, `..._panel_3.png`, …) sem perder o anterior.
  (Funciona enquanto as imagens-fonte ainda existirem em disco.)
