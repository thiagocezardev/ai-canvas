# AI Canvas Studio

Abra index.html pelo portfólio para editar imagens locais. Importe PNG, JPEG ou WebP. Selecione uma camada e arraste com Recortar ou clique em Por cor para separar pixels contíguos. O fundo fica transparente na área recortada. Use a lista à esquerda para reordenar camadas. Clique nas miniaturas inferiores para recuperar versões.

O salvamento usa IndexedDB por origem e perfil do navegador. Antes de mudar de endereço, exporte o projeto em JSON. Para restaurar, use Abrir e Importar projeto JSON.

## Privacidade e autenticação

Leia o [termo de privacidade](PRIVACIDADE.md) no projeto ou no painel Gemini. A versão oauth-only-v1 remove o uso de chaves pessoais. GEMINI_API_KEY não é lida pelo aplicativo. Não configure essa variável, nem use uma chave como segredo de cliente. Os caminhos antigos de importação e geração por chave estão desativados.

Para edição local, abra index.html sem autenticação. Para IA, use Node.js 22 e um cliente OAuth do tipo aplicativo da Web.

1. Habilite a API do Gemini no projeto Google Cloud. Configure o consentimento OAuth e o acesso dos usuários de teste. A conta precisa de permissão para usar o projeto de cota.
2. Cadastre a URI de retorno exata http://127.0.0.1:5678/ai-canvas/google/callback no cliente. Se usar a porta 4180, cadastre http://127.0.0.1:4180/ai-canvas/google/callback.
3. Disponibilize GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no ambiente do processo do servidor. O segredo do cliente identifica o aplicativo ao Google e é enviado ao endpoint de troca de código. Nunca salve credenciais no diretório do portfólio.
4. Encerre servidores antigos, inicie Iniciar.cmd e abra http://127.0.0.1:5678/ai-canvas/. Na porta alternativa use as instruções abaixo. Recarregue abas antigas. A rota relativa config deve informar policy igual a oauth-only-v1.
5. Escolha Conectar Gemini, informe o ID alfanumérico do projeto, leia o termo e autorize pelo Google. O servidor não requer API Keys API. A sessão usa OAuth com PKCE, escopo cloud-platform e acesso online. Não há renovação automática. O token permanece na memória da sessão local e é enviado ao Gemini para autorizar requisições. Desconectar não revoga a concessão da conta. Para revisar acessos, use https://myaccount.google.com/connections.

A versão anterior transmitia a chave ao Google para autenticação. Se quiser invalidar uma chave antiga, revise seu uso em outros aplicativos e revogue-a pelo Google AI Studio. A nova versão não altera credenciais da conta.

O filtro de texto é uma defesa adicional, não uma ferramenta de detecção universal. Não inclua segredos em prompts, imagens, referências ou documentos. O envio de imagens usa apenas os pixels recodificados em PNG. Não publique este servidor em rede nem registre corpos de requisição, cabeçalhos, códigos de autorização ou tokens.

Execute node sessions.test.mjs e node mapping.test.mjs. Os testes usam respostas simuladas sem acessar contas reais.

## Criação em camadas

Gerar em camadas solicita a imagem e, por padrão, realiza uma segunda chamada ao Gemini para mapear até 24 objetos visíveis. As duas operações podem consumir cota. A imagem completa fica na primeira versão da camada de fundo. Desfazer imediatamente após a separação restaura a cena plana. O fundo sob as partes removidas recebe uma aproximação local pelas cores vizinhas. Detalhes ocultos não são recuperados.

Para imagens existentes, selecione uma camada e use Mapear objetos desta camada. Se precisar restringir a busca, escolha Separar objetos e descreva os itens. Para mudar só uma parte, clique nela, use Editar esta camada e descreva a alteração. O novo conteúdo é limitado ao contorno original. Cada parte mantém suas versões.

### Mapeamento por contornos

O servidor solicita contornos normalizados ao Gemini. O navegador rasteriza cada silhueta em uma máscara independente. Se a resposta for interrompida, os registros completos são aproveitados sem chamada extra. Contornos finos, vazados ou parcialmente ocultos podem ficar imprecisos. Em caso de mapeamento parcial, selecione o fundo e use Separar objetos para buscar os itens restantes.

Reinicie o servidor após atualizar o código. A porta padrão é 5678. Para usar a origem anterior, execute no PowerShell na pasta ai-canvas:

    $env:CANVAS_PORT = '4180'
    node server.mjs

Use a mesma origem em que o projeto foi criado para acessar o IndexedDB. Rode node mapping.test.mjs para testar respostas truncadas sem chamar o Gemini.
