AI Canvas Studio · Versão 1.0

## Termo de privacidade e proteção da chave de API

O AI Canvas Studio não solicita, importa, lê, armazena nem transmite sua chave pessoal de API do Gemini. Ela não é necessária para usar o editor. Não a cole em nenhum campo.

### 1. Edição no dispositivo

Você pode editar sem entrar na conta Google. Imagens, referências, textos e versões ficam no armazenamento local do navegador. Salvar, mover, recortar por cor e exportar não enviam o projeto ao Google. Arquivos exportados podem conter imagens e textos do projeto. Escolha onde salvá-los e com quem compartilhá-los.

### 2. Autorização opcional

Para usar IA, você autoriza o acesso na página do Google. O servidor local troca um código de uso único por um token OAuth temporário. O escopo cloud-platform permite acesso amplo conforme as suas permissões. O editor usa o token apenas para solicitar operações do Gemini. Ele não consulta a lista nem o valor de chaves de API.

### 3. O que sai do dispositivo

Ao gerar, editar ou separar objetos, o servidor envia ao Google por HTTPS o token, o ID do projeto Cloud, os parâmetros, as instruções e as imagens necessárias à operação. Uma referência selecionada também é enviada na geração ou edição. A separação automática envia a imagem gerada para uma segunda análise. Podem incidir custos. O tratamento desses dados pelo Google segue os termos do serviço contratado.

### 4. Duração e desconexão

O servidor mantém o token em memória por até 30 minutos de uso autorizado, sem renovação automática. A aba recebe um identificador temporário, sem acesso ao token. Desconectar encerra a sessão local. Ao fechar a aba, a tentativa de encerramento pode falhar e a sessão expirará pelo prazo. A desconexão não cancela solicitações já enviadas, não revoga permissões na conta Google e não apaga seus projetos.

### 5. Limites da proteção

Não inclua chaves ou outros segredos nos textos, imagens ou referências. O filtro de texto é preventivo e não reconhece todos os formatos nem segredos visíveis em imagens. Este compromisso se aplica à autenticação desta versão no servidor local. Não cobre extensões, programas externos, sincronização de arquivos ou versões anteriores que enviavam a chave ao Google.

Se preferir manter todo o conteúdo no dispositivo, continue sem conectar o Gemini.
