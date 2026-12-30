# AI Canvas Studio — Editor de imagens generativas baseado em componentes

Atue como um engenheiro de software sênior, arquiteto de sistemas, especialista em inteligência artificial generativa, processamento de imagens e UX/UI Design.

Desenvolva uma aplicação web funcional para criação, edição e composição de imagens utilizando inteligência artificial, com foco em componentização de imagens, edição não destrutiva e versionamento independente de assets.

A aplicação não deve funcionar apenas como um gerador convencional de imagens, mas como um ambiente de trabalho visual no qual cada elemento de uma imagem possa ser manipulado e regenerado individualmente.

## 1. Objetivo do produto

Permitir que o usuário gere uma imagem a partir de um prompt, decomponha automaticamente essa imagem em elementos independentes e edite cada elemento utilizando inteligência artificial, sem precisar regenerar toda a composição.

Cada elemento deve ser tratado como um asset independente, com propriedades, prompts, versões e histórico próprios.

Utilize como referências conceituais:

- Figma: manipulação de componentes e canvas.
- Photoshop: camadas, máscaras e edição não destrutiva.
- ComfyUI: integração com diferentes modelos de inteligência artificial.
- Git: versionamento e recuperação de estados anteriores.

## 2. Geração inicial de imagens

Disponibilize uma interface de geração contendo:

- Campo de prompt.
- Campo de prompt negativo, quando suportado.
- Seleção do provedor de inteligência artificial.
- Seleção do modelo de geração.
- Configuração de resolução.
- Proporção da imagem.
- Quantidade de variações.
- Seed, quando suportado.
- Upload opcional de imagens de referência.

Permita que o usuário selecione qual modelo será responsável pela geração da imagem.

A arquitetura deve permitir a integração de diferentes provedores, como Google Gemini, Imagen, OpenAI, FLUX, Stable Diffusion e outros serviços compatíveis.

Não vincule a lógica da aplicação exclusivamente a um único provedor.

## 3. Análise e decomposição inteligente da imagem

Após a geração ou importação de uma imagem, permita que o usuário execute um processo de análise inteligente da cena.

Esse processo deve utilizar um modelo de inteligência artificial independente do modelo utilizado para geração.

O sistema deverá identificar:

- Objetos.
- Pessoas e personagens.
- Elementos decorativos.
- Elementos arquitetônicos.
- Vegetação.
- Textos.
- Elementos em primeiro plano.
- Elementos em segundo plano.
- Fundo da imagem.
- Relações de profundidade e sobreposição entre elementos, quando possível.

Para cada elemento identificado, obtenha:

- Identificador único.
- Nome semântico.
- Descrição visual.
- Bounding box.
- Máscara de segmentação.
- Posição original.
- Dimensões.
- Ordem estimada de profundidade.
- Relações espaciais com outros elementos.

Utilize modelos de visão computacional e segmentação de imagens para produzir máscaras precisas.

Não utilize apenas bounding boxes ou recortes retangulares como substitutos para segmentação real.

Permita que o usuário corrija manualmente as máscaras, agrupe elementos ou divida objetos detectados incorretamente.

## 4. Extração de assets e reconstrução da cena

Transforme os objetos identificados em assets independentes, preferencialmente utilizando imagens PNG ou WebP com canal alpha.

Cada asset deve possuir transparência real, permitindo sua sobreposição a outros elementos.

Ao extrair um objeto:

1. Gere sua máscara de segmentação.
2. Remova o fundo do objeto.
3. Preserve sua aparência original.
4. Armazene o asset independentemente.
5. Preserve sua posição na composição.
6. Reconstrua, quando necessário, a região anteriormente ocupada pelo objeto utilizando inpainting.

A reconstrução do fundo deve permitir que um objeto seja movido ou removido sem deixar uma cópia residual, buracos ou regiões vazias na imagem original.

Diferencie regiões originalmente visíveis de regiões reconstruídas por IA.

Preserve sempre a imagem original como referência imutável.

## 5. Canvas interativo

Implemente um editor visual baseado em canvas, com suporte a múltiplas camadas.

Cada asset deve funcionar como um objeto independente.

Permita:

- Selecionar objetos individualmente.
- Arrastar e soltar.
- Redimensionar.
- Rotacionar.
- Espelhar.
- Alterar opacidade.
- Alterar ordem de sobreposição.
- Duplicar.
- Excluir.
- Ocultar.
- Bloquear.
- Agrupar e desagrupar.
- Copiar e colar.
- Alinhar elementos.
- Editar máscaras.
- Desfazer e refazer operações.
- Aplicar zoom e navegar pelo canvas.

A manipulação de um asset não deve alterar os pixels dos demais assets.

Utilize uma biblioteca apropriada para manipulação de objetos gráficos, como Fabric.js ou Konva.js.

## 6. Edição generativa individual de assets

Ao selecionar um objeto, disponibilize um painel de edição por inteligência artificial exclusivo para aquele elemento.

O usuário deverá poder:

- Visualizar o prompt associado ao objeto.
- Editar o prompt.
- Adicionar instruções complementares.
- Selecionar outro modelo de inteligência artificial.
- Gerar novas variações.
- Alterar estilo.
- Alterar cores.
- Alterar materiais e texturas.
- Alterar formato.
- Substituir completamente o objeto.
- Remover ou reconstruir partes do objeto.
- Utilizar imagens de referência.

Ofereça dois modos de edição:

### Modo isolado

O modelo recebe apenas o asset selecionado, sua máscara, suas referências e o prompt individual.

### Modo contextual

O modelo recebe o asset selecionado e informações sobre a composição completa, incluindo iluminação, perspectiva, estilo visual, paleta de cores e elementos próximos.

O modo contextual deve utilizar a cena como referência, sem modificar diretamente os demais assets.

Após a geração, execute novamente a segmentação ou remoção de fundo quando necessário.

O resultado deve substituir visualmente apenas o asset selecionado, preservando os demais elementos.

Permita configurar se a nova versão deverá preservar as dimensões, proporções e posicionamento da versão anterior.

## 7. Versionamento individual de assets

Implemente um sistema de versionamento não destrutivo.

Cada asset deverá possuir um histórico independente de versões geradas pela inteligência artificial.

Para cada versão, armazene:

- Identificador da versão.
- Identificador da versão de origem.
- Imagem gerada.
- Máscara de segmentação.
- Prompt utilizado.
- Prompt negativo.
- Provedor e modelo utilizados.
- Parâmetros de geração.
- Seed, quando disponível.
- Data e hora.
- Imagens de referência.
- Miniatura.
- Nome personalizado.

Permita que o usuário:

- Navegue visualmente entre versões.
- Alterne instantaneamente entre versões anteriores.
- Compare duas versões lado a lado.
- Marque versões como favoritas.
- Renomeie versões.
- Restaure versões antigas.
- Gere novas versões a partir de qualquer versão anterior.
- Exclua versões não utilizadas.

Implemente uma estrutura de versionamento ramificada, permitindo que diferentes alternativas sejam derivadas de uma mesma versão.

Nunca sobrescreva automaticamente uma versão anterior.

A troca entre versões existentes não deve exigir uma nova chamada de inteligência artificial.

Separe o versionamento do conteúdo visual do asset das suas propriedades de transformação no canvas.

## 8. Gerenciamento do fundo

Trate o fundo como um asset especial, também versionável.

Permita:

- Remover o fundo.
- Substituir o fundo.
- Gerar novos fundos por prompt.
- Importar fundos personalizados.
- Alternar entre versões de fundo.
- Utilizar fundo transparente.
- Reconstruir regiões ocultas.
- Expandir a área da imagem utilizando outpainting.

A alteração do fundo não deve modificar os assets de primeiro plano.

## 9. Biblioteca de assets

Crie uma biblioteca de assets reutilizáveis.

Permita salvar elementos produzidos em um projeto e reutilizá-los em outras composições.

Disponibilize:

- Miniaturas.
- Busca por nome.
- Busca por descrição.
- Categorias.
- Tags.
- Favoritos.
- Histórico de versões.
- Importação de assets externos.
- Inserção de assets no canvas por drag and drop.

Diferencie o asset original de suas instâncias dentro de uma composição.

Permita criar cópias independentes ou instâncias vinculadas a um mesmo asset.

## 10. Interface do usuário

Crie uma interface profissional, moderna, responsiva e voltada para produtividade, inspirada em ferramentas de design gráfico.

Utilize preferencialmente um tema escuro, com cores neutras e destaque visual para os elementos selecionados.

Organize a interface nas seguintes regiões:

### Barra superior

- Nome do projeto.
- Criar projeto.
- Abrir projeto.
- Salvar projeto.
- Desfazer e refazer.
- Configurações.
- Exportar.

### Painel lateral esquerdo

- Árvore de camadas.
- Biblioteca de assets.
- Elementos detectados.
- Controles de visibilidade e bloqueio.
- Ordenação por drag and drop.

### Área central

- Canvas interativo.
- Seleção de objetos.
- Controles de transformação.
- Zoom.
- Navegação.
- Guias de alinhamento.
- Visualização de transparência.

### Painel lateral direito

- Propriedades do objeto selecionado.
- Prompt individual.
- Seleção de modelo de IA.
- Parâmetros de geração.
- Controles de máscara.
- Botão de geração de novas versões.

### Painel inferior

- Histórico visual de versões do asset selecionado.
- Miniaturas clicáveis.
- Comparação de versões.
- Indicador da versão ativa.
- Navegação entre ramificações.

Inclua estados de carregamento, progresso de processamento, mensagens de erro e feedback visual durante operações assíncronas.

## 11. Arquitetura de inteligência artificial

Separe as responsabilidades dos modelos de IA em serviços independentes:

- Image Generation Service: geração de imagens.
- Vision Analysis Service: reconhecimento e descrição de objetos.
- Segmentation Service: geração de máscaras.
- Background Removal Service: extração de objetos.
- Inpainting Service: reconstrução de regiões.
- Outpainting Service: expansão de imagens.
- Asset Editing Service: edição generativa individual.
- Context Analysis Service: análise de estilo, iluminação e perspectiva.

Implemente uma arquitetura baseada em adapters para integração de diferentes provedores.

Permita que o usuário configure um modelo diferente para cada responsabilidade.

Cada provedor deve declarar suas capacidades suportadas.

Não apresente parâmetros ou funcionalidades incompatíveis com o modelo selecionado.

Centralize as chamadas externas no backend e mantenha as chaves de API protegidas.

Nunca exponha credenciais no código frontend.

## 12. Modelo de dados

Estruture a aplicação utilizando as seguintes entidades:

### Project

Representa um projeto completo, contendo configurações, cenas e referências.

### Scene

Representa uma composição visual, contendo dimensões, fundo, camadas e instâncias de assets.

### Asset

Representa um elemento visual independente, contendo identidade, descrição, categoria e histórico de versões.

### AssetVersion

Representa uma versão imutável de um asset, contendo imagem, máscara, prompt, parâmetros, modelo e referência à versão de origem.

### AssetInstance

Representa uma instância de um asset dentro de uma cena, contendo:

- Asset ID.
- Active Version ID.
- Posição X e Y.
- Largura e altura.
- Escala.
- Rotação.
- Opacidade.
- Z-index.
- Visibilidade.
- Estado de bloqueio.

### GenerationJob

Representa uma operação assíncrona de inteligência artificial, contendo status, parâmetros, resultados e possíveis erros.

### SceneRevision

Representa um estado recuperável da composição completa, contendo as instâncias, transformações e versões ativas.

Utilize identificadores únicos e mantenha as referências entre entidades consistentes.

## 13. Persistência e gerenciamento de projetos

Permita:

- Criar múltiplos projetos.
- Salvar automaticamente.
- Reabrir projetos existentes.
- Duplicar projetos.
- Recuperar estados anteriores da composição.
- Persistir imagens, máscaras, prompts e históricos.
- Importar e exportar projetos completos.

Utilize IndexedDB para persistência local no MVP, com uma camada de abstração que permita migração futura para armazenamento remoto.

Evite armazenar grandes imagens em localStorage.

Garanta que a atualização da página não provoque perda dos assets ou de suas versões.

## 14. Exportação

Permita exportar:

- Composição completa em PNG.
- Composição completa em JPEG.
- Composição completa em WebP.
- Imagem com fundo transparente.
- Asset individual.
- Todas as camadas separadamente em um arquivo ZIP.
- Projeto completo com manifesto JSON, imagens, máscaras e histórico de versões.

Permita configurar resolução, qualidade e escala de exportação.

A imagem exportada deve corresponder à composição visível no canvas, respeitando transformações, transparências e ordem das camadas.

## 15. Stack tecnológica sugerida

Utilize preferencialmente:

- React.
- TypeScript.
- Tailwind CSS.
- Fabric.js ou Konva.js.
- Zustand para gerenciamento de estado.
- IndexedDB para persistência local.
- Backend Node.js para integração segura com APIs externas, caso suportado pelo ambiente.

Organize o código de maneira modular, separando componentes visuais, domínio, serviços de inteligência artificial, persistência e gerenciamento de estado.

Evite componentes monolíticos e dependências desnecessárias.

Adapte a stack às capacidades reais do ambiente de execução.

## 16. Tratamento de erros e desempenho

Implemente:

- Processamento assíncrono.
- Fila de operações generativas.
- Cancelamento de operações quando suportado.
- Cache de resultados.
- Reaproveitamento de assets existentes.
- Tratamento de falhas de API.
- Controle de requisições duplicadas.
- Indicadores de progresso.
- Confirmação para operações destrutivas.
- Estimativa de custo de geração, quando disponível.

A aplicação deve permanecer utilizável enquanto operações de IA são processadas.

Não regenere assets que não foram modificados.

## 17. Estratégia de implementação

Implemente o produto incrementalmente, priorizando funcionalidades reais.

### Fase 1 — MVP

- Geração e importação de imagens.
- Análise e segmentação de objetos.
- Extração de assets transparentes.
- Canvas com camadas independentes.
- Manipulação de objetos.
- Edição generativa individual.
- Histórico de versões por asset.
- Persistência local.
- Exportação da composição.

### Fase 2 — Recursos avançados

- Múltiplos provedores de IA.
- Versionamento ramificado.
- Biblioteca de assets reutilizáveis.
- Edição contextual.
- Reconstrução inteligente do fundo.
- Histórico completo de cenas.
- Exportação de projetos.

### Fase 3 — Evolução

- Armazenamento em nuvem.
- Colaboração em tempo real.
- Compartilhamento de projetos.
- Processamento em lote.
- Automação de workflows.
- Integração com ferramentas externas.

## 18. Critérios de aceitação

Considere o MVP funcional quando for possível executar o seguinte fluxo:

1. O usuário informa um prompt para gerar uma imagem contendo uma sala, um sofá, uma mesa, uma luminária e uma planta.
2. A inteligência artificial gera a imagem.
3. O sistema identifica e segmenta os elementos.
4. Cada elemento aparece como uma camada independente no canvas.
5. O usuário move o sofá sem alterar os demais objetos.
6. O usuário seleciona a planta e solicita uma versão com outra espécie.
7. Apenas a planta é regenerada.
8. A versão anterior da planta permanece disponível.
9. O usuário alterna entre as versões sem realizar novas chamadas de IA.
10. O usuário altera o fundo sem regenerar os objetos.
11. O usuário salva o projeto e consegue reabri-lo posteriormente.
12. O usuário exporta a composição final.

## 19. Diretrizes obrigatórias

- Não desenvolva apenas um mockup visual.
- Não simule funcionalidades de inteligência artificial como se fossem integrações reais.
- Não utilize imagens estáticas para representar funcionalidades que deveriam ser dinâmicas.
- Não regenere a composição completa para modificar apenas um asset.
- Preserve os resultados anteriores.
- Utilize segmentação real sempre que possível.
- Quando uma funcionalidade depender de uma API externa indisponível, implemente a interface de integração e informe explicitamente a dependência.
- Diferencie funcionalidades implementadas, experimentais e pendentes.
- Utilize dados de demonstração apenas em um modo demo claramente identificado.
- Priorize a integridade dos dados e a edição não destrutiva.

Comece implementando o MVP funcional, com uma arquitetura extensível e uma interface visual completa.

O objetivo central é transformar a geração de imagens por inteligência artificial em um processo iterativo, modular, reutilizável e versionável, eliminando a necessidade de recriar toda a imagem sempre que um único elemento precisar ser alterado.