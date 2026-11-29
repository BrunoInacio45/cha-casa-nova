# Projeto: Site Chá de Casa Nova — Bruno & Wdi

## 1. Seu papel e objetivo

Atue como um engenheiro de software sênior, com experiência em React, TypeScript, Supabase, PostgreSQL, segurança de aplicações web e desenvolvimento de interfaces responsivas.

Sua missão é transformar o protótipo visual criado no Google Stitch em uma aplicação web completa, funcional, segura e preparada para publicação futura.

O projeto será o site do Chá de Casa Nova de **Bruno & Wdi**.

O sistema terá duas áreas principais:

1. **Área pública:** convite do evento, lista de presentes, reservas, confirmação de presença e PIX.
2. **Área administrativa:** gerenciamento de presentes, convidados, reservas e configurações do evento.

O projeto deve ser desenvolvido como uma única aplicação frontend, utilizando o mesmo banco de dados e a mesma infraestrutura do Supabase.

Não desenvolva um backend tradicional separado. Utilize o Supabase diretamente pelo frontend, com PostgreSQL, Supabase Auth, Storage, políticas RLS e funções SQL quando necessário.

### Regra fundamental

O ZIP exportado do Google Stitch é a principal referência visual do projeto.

Antes de começar a desenvolver:

- Extraia e examine todos os arquivos do ZIP.
- Identifique todas as telas, componentes, estilos, imagens, fontes e interações existentes.
- Entenda como as páginas se relacionam.
- Utilize o código existente como referência e reaproveite o máximo possível.
- Preserve a identidade visual, os espaçamentos, as proporções, a tipografia, as cores e a composição das telas.

**Não redesenhe o site por preferência pessoal. Não substitua o design do Stitch por um template genérico.**

O objetivo é transformar o protótipo em uma aplicação real, preservando sua aparência.

---

## 2. Informações do evento

Utilize os seguintes dados na aplicação:

- Nome em destaque: **Bruno & Wdi**
- Evento: Chá de Casa Nova
- Data: 09/01/2027
- Horário: 17h
- Local: Condomínio Debran Residence
- Endereço: Rua Honório Pires França, 427
- Cidade: Uberaba - MG

Mensagem obrigatória sobre bebidas:

"Fique à vontade para levar sua bebida alcoólica."

O nome Bruno & Wdi deve ter destaque na primeira dobra da página inicial. "Chá de Casa Nova" será uma identificação secundária.

Centralize os dados do evento em um local de fácil manutenção, evitando duplicações desnecessárias pelo código.

---

## 3. Tecnologias e arquitetura

Utilize preferencialmente:

- React
- TypeScript
- Vite
- Tailwind CSS
- Supabase
- PostgreSQL
- Supabase Auth
- Supabase Storage
- React Router para navegação entre páginas

Utilize bibliotecas adicionais somente quando trouxerem benefício real ao projeto.

A aplicação deverá ter uma estrutura organizada, com separação clara entre:

- Páginas.
- Componentes reutilizáveis.
- Serviços de acesso ao Supabase.
- Hooks.
- Tipagens.
- Contextos e estados globais, quando necessários.
- Configurações.
- Utilitários.
- Estilos.

Não concentre toda a lógica em um único arquivo.

Utilize variáveis de ambiente para configurações sensíveis e de infraestrutura.

Crie um arquivo `.env.example` documentando as variáveis necessárias.

Nunca coloque a chave `service_role` do Supabase no frontend.

A aplicação deverá funcionar localmente durante o desenvolvimento e ficar preparada para publicação futura na Vercel.

**Não faça o deploy agora.** Hospedagem, domínio, DNS e configuração de produção serão tratados em uma etapa posterior.

---

## 4. Identidade visual e experiência

A identidade visual deve seguir fielmente o protótipo do Stitch.

Diretrizes já definidas:

- Estilo casual.
- Minimalista.
- Contemporâneo.
- Descontraído.
- Leve e acolhedor.
- Base de cores neutras.
- Destaques pontuais em verde-sálvia.
- Tipografia moderna, com personalidade nos títulos e excelente legibilidade nos textos.
- Cantos levemente arredondados.
- Espaçamentos generosos.
- Ícones discretos.
- Elementos gráficos pequenos e sutis.
- Microanimações discretas.

Referências de cores identificadas no documento visual:

- Off-white: `#FBF9F6`
- Verde-sálvia escuro: `#435849`
- Grafite para textos.
- Tons neutros complementares.

Respeite as fontes identificadas no protótipo, incluindo Instrument Sans e Manrope, quando disponíveis nos arquivos.

### Restrições visuais

Não utilizar:

- Fotografias de casas, salas, cozinhas ou quartos.
- Imagens de ambientes decorados.
- Estética de imobiliária ou arquitetura.
- Visual infantil.
- Romantismo exagerado.
- Gradientes excessivos.
- Aparência de e-commerce tradicional.

As imagens dos produtos da lista de presentes são uma exceção e devem ser utilizadas normalmente.

O resultado precisa parecer um convite digital personalizado, e não uma loja virtual genérica.

### Responsividade

Desenvolva com abordagem mobile-first.

O site deverá funcionar muito bem em:

- Celulares.
- Tablets.
- Notebooks.
- Desktops.

Dê atenção especial à experiência mobile, pois grande parte dos convidados acessará o convite pelo celular.

---

# 5. Área pública

## 5.1. Página inicial — `/`

A home será a página principal do convite.

Deve conter:

- Bruno & Wdi em destaque.
- Identificação Chá de Casa Nova.
- Texto de boas-vindas.
- Informações do evento.
- Endereço.
- Data e horário.
- Botão para abrir a localização no Google Maps.
- Botão para confirmar presença.
- Informação sobre bebidas alcoólicas.
- Chamada discreta para conhecer a lista de presentes.

Utilize como referência os textos abaixo, adaptando apenas o necessário para manter a composição visual do Stitch.

**Texto principal:**

"Um novo capítulo, uma casa cheia de histórias."

"Temos um novo cantinho e queremos celebrar esse momento com pessoas especiais. E você faz parte dessa história!"

**Chamada para a lista:**

"Sua presença é o nosso maior presente. Mas, se quiser nos presentear também, preparamos uma listinha com algumas sugestões. Fique à vontade para conhecer!"

A lista de presentes deve ser acessada por um botão ou chamada visual que leve à página `/presentes`.

A navegação deve ser agradável, sem pressão para que o convidado compre presentes.

## 5.2. Lista de presentes — `/presentes`

Esta é uma das funcionalidades mais importantes do projeto.

A lista deverá apresentar os produtos em uma grade de cards, não em uma lista vertical tradicional.

Cada produto deve apresentar:

- Imagem.
- Nome.
- Descrição curta.
- Categoria.
- Botão principal "Vou levar!".
- Botão secundário "Onde encontrar?".

### Categorias

As categorias devem ser cadastradas e gerenciadas pelo painel administrativo.

Exemplos iniciais:

- Cozinha.
- Banheiro.
- Quarto.
- Lavanderia.
- Sala.
- Outros.

O sistema deverá permitir criar, editar e excluir categorias, respeitando os produtos vinculados.

Na página pública, o visitante poderá filtrar os produtos por categoria.

Também deverá existir uma opção para visualizar todos os produtos.

### Cadastro e apresentação dos produtos

Cada produto terá:

- Identificador.
- Nome.
- Descrição.
- Categoria.
- Imagem.
- Um ou mais links de lojas.
- Status de disponibilidade.
- Data de cadastro.

A imagem poderá ser cadastrada por upload de arquivo ou URL externa.

Cada produto representa uma única unidade disponível para reserva. Não precisamos de controle de estoque ou quantidade múltipla.

### Produtos reservados

Quando um produto for reservado:

- Ele continuará aparecendo na grade.
- O botão "Vou levar!" ficará desabilitado.
- O card deverá indicar visualmente que o presente já foi escolhido.
- Exibir uma identificação como "Já escolhido ❤️".
- Não permitir uma segunda reserva.

Não exibir publicamente o nome ou telefone de quem reservou.

A reserva deverá ser concluída por uma operação atômica no banco de dados, impedindo que duas pessoas reservem o mesmo produto simultaneamente.

Se duas pessoas tentarem reservar o mesmo item praticamente ao mesmo tempo, apenas uma operação poderá ser concluída.

A outra pessoa deverá receber uma mensagem amigável informando que o produto acabou de ser reservado.

### Botão "Onde encontrar?"

Ao clicar nesse botão, abrir um modal ou componente equivalente com os links de lojas cadastrados para aquele produto.

Cada link deverá apresentar:

- Nome da loja.
- URL.
- Possibilidade de abrir em nova aba.

Um mesmo produto poderá ter vários links de lojas diferentes.

Não implementar carrinho de compras, checkout ou pagamento de produtos.

## 5.3. Identificação dos convidados

A identificação será compartilhada entre reservas de presentes e confirmação de presença.

Quando o visitante clicar em "Vou levar!" ou "Confirmar presença", solicitar:

- Nome completo.
- Telefone com DDD.

Não solicitar e-mail, senha, código SMS ou verificação de identidade.

O visitante poderá navegar livremente pelo site e pela lista de presentes sem preencher seus dados.

Depois que o visitante informar seus dados, armazenar a identificação para que não precise preenchê-los novamente nas próximas ações naquele navegador.

### Identificação privada

Não confundir identificação com autenticação forte.

Não queremos obrigar os convidados a criar contas.

Implemente um mecanismo de identificação privada, baseado em um token aleatório e seguro gerado no navegador.

Esse identificador deverá permitir que o visitante gerencie suas próprias reservas e sua confirmação de presença.

Armazene no banco apenas o hash do token sempre que possível, evitando persistir o segredo em texto puro.

O token deverá ser armazenado no navegador e reutilizado nas próximas visitas.

Não utilizar apenas nome e telefone como autorização para cancelar ou alterar registros.

Não permitir que uma pessoa consulte ou modifique reservas de outras pessoas apenas informando nome ou telefone.

Caso o visitante perca os dados locais do navegador, não prometa recuperação automática da reserva, pois não haverá autenticação ou verificação de identidade.

## 5.4. Fluxo de reserva — "Vou levar!"

Ao clicar em "Vou levar!":

1. Verificar se o visitante já possui identificação armazenada.
2. Caso não possua, solicitar nome completo e telefone com DDD.
3. Caso já possua, utilizar os dados existentes.
4. Apresentar uma confirmação da intenção de reservar.
5. Executar a reserva no banco de dados.
6. Verificar novamente a disponibilidade do produto no próprio banco.
7. Confirmar a reserva somente se o produto ainda estiver disponível.
8. Exibir uma mensagem de sucesso.
9. Atualizar o card na lista para "Já escolhido ❤️".

A reserva deve ser independente da confirmação de presença.

Reservar um presente não significa que a pessoa confirmou presença no evento.

O visitante poderá reservar mais de um presente, mas cada produto só poderá ser reservado uma vez.

## 5.5. Seção "Meus presentes"

Criar uma seção discreta dentro da página da lista de presentes.

Não criar uma página inteira somente para isso.

Pode ser um modal, painel lateral ou seção expansível, desde que respeite o design do Stitch.

Essa área deverá mostrar somente os presentes reservados pelo visitante identificado naquele navegador.

Exibir:

- Imagem do produto.
- Nome.
- Categoria.
- Links das lojas.
- Opção de cancelar reserva.

Ao cancelar:

- Solicitar confirmação da ação.
- Validar o identificador privado.
- Cancelar a reserva no banco.
- Tornar o produto disponível novamente.
- Atualizar a interface.

Não permitir o cancelamento de reservas pertencentes a outras pessoas.

## 5.6. Confirmação de presença — RSVP

Criar o fluxo de confirmação de presença acessível pela home.

Solicitar:

- Nome completo do responsável pela confirmação.
- Telefone com DDD.
- Nome das pessoas que irão acompanhá-lo.

O usuário deverá poder:

- Adicionar acompanhantes dinamicamente.
- Remover acompanhantes.
- Confirmar a presença.

Não exigir que o responsável informe os próprios dados novamente caso já tenha feito uma reserva e sua identificação esteja disponível no navegador.

A confirmação de presença é independente da reserva de presentes.

Uma pessoa poderá confirmar presença sem reservar nenhum presente.

Também poderá reservar um presente sem confirmar presença.

### Alteração e cancelamento do RSVP

Permitir que o responsável:

- Consulte sua confirmação.
- Altere os nomes dos acompanhantes.
- Adicione ou remova acompanhantes.
- Atualize os dados informados.
- Cancele sua confirmação.

As operações deverão exigir o identificador privado armazenado no navegador.

Não expor publicamente a lista de convidados, telefones ou acompanhantes.

## 5.7. PIX

Criar uma seção secundária na página de presentes com o título:

"Prefere nos presentear com um PIX?"

A seção deverá apresentar:

- Chave PIX.
- Botão para copiar a chave.
- Feedback visual após copiar.
- QR Code correspondente.

A chave PIX e o QR Code deverão ser configuráveis pelo painel administrativo.

O QR Code poderá ser cadastrado por upload de imagem.

Não deixar chave PIX ou QR Code fixos no código-fonte.

Não implementar integração de pagamento ou confirmação automática de transações. A seção será apenas informativa.

---

# 6. Painel administrativo

Rota principal: `/admin`

O painel será online e protegido por login e senha.

Não deverá existir uma tela pública de cadastro de administradores.

Utilize Supabase Auth para autenticação administrativa.

O administrador inicial deverá ser criado previamente por um procedimento seguro de implantação, por exemplo, pelo painel do Supabase ou por ferramenta administrativa apropriada.

Não inserir usuário e senha padrão diretamente no código.

Não permitir que qualquer pessoa crie uma conta administrativa pela aplicação pública.

Após login, apresentar um dashboard simples.

### Dashboard

O dashboard deverá conter três páginas ou atalhos principais:

1. Cadastrar presentes.
2. Lista de convidados.
3. Visualizar lista de presentes.

Também deverá apresentar indicadores simples:

- Total de presentes cadastrados.
- Total de presentes reservados.
- Total de convidados responsáveis confirmados.
- Total de pessoas confirmadas, incluindo acompanhantes.

A interface administrativa deverá ser limpa, prática e funcional.

Não exagerar em gráficos, efeitos ou elementos decorativos.

## 6.1. Cadastrar presentes

Rota sugerida: `/admin/presentes`

Permitir:

- Cadastrar produtos.
- Editar produtos.
- Excluir produtos, respeitando reservas existentes.
- Criar categorias.
- Editar categorias.
- Excluir categorias sem comprometer os produtos existentes.
- Fazer upload de imagens.
- Informar URL de imagem.
- Adicionar múltiplos links de lojas.
- Remover links.
- Definir categoria.
- Controlar a disponibilidade do produto.

Os produtos deverão ser persistidos no Supabase.

Utilize Supabase Storage para armazenar as imagens enviadas por upload.

Considere também um status ativo/inativo para permitir ocultar temporariamente produtos sem precisar excluí-los.

Produtos reservados não devem ser excluídos inadvertidamente. Se houver uma tentativa de exclusão, apresentar confirmação e aplicar uma regra consistente para preservar o histórico das reservas.

## 6.2. Lista de convidados

Rota sugerida: `/admin/convidados`

Apresentar uma tabela simples com:

- Nome do responsável.
- Telefone.
- Nomes dos acompanhantes.
- Quantidade total de pessoas.
- Data e horário da confirmação.

A quantidade total deverá considerar o responsável e todos os acompanhantes.

Permitir visualizar os dados de forma clara e organizada.

Não é necessário criar recursos avançados de CRM.

## 6.3. Visualizar lista de presentes

Rota sugerida: `/admin/lista`

Apresentar uma tabela simples com:

- Nome do produto.
- Categoria.
- Status.
- Nome de quem reservou.
- Telefone de quem reservou.

O administrador poderá visualizar os dados completos das reservas.

Essa informação é privada e deverá ficar acessível somente ao administrador autenticado.

## 6.4. Configurações do evento e PIX

Disponibilizar no painel administrativo uma área simples para configurar:

- Chave PIX.
- QR Code.
- Imagem do QR Code.

Não é necessário criar uma quarta página principal no dashboard. As configurações podem ficar em uma seção acessível a partir do próprio painel.

As alterações deverão refletir na área pública sem precisar alterar o código-fonte.

---

# 7. Banco de dados e Supabase

Modele o banco de dados de forma organizada e consistente.

As entidades deverão contemplar, no mínimo:

### Produtos

- id
- name
- description
- category_id
- image_url
- active
- created_at
- updated_at

### Categorias

- id
- name
- created_at

### Links de lojas

- id
- product_id
- store_name
- url
- created_at

### Identificação dos convidados

- id
- full_name
- phone
- private_token_hash
- created_at
- updated_at

### Reservas

- id
- product_id
- guest_id
- status
- created_at
- canceled_at

### Confirmações de presença

- id
- guest_id
- status
- created_at
- updated_at
- canceled_at

### Acompanhantes

- id
- rsvp_id
- name
- created_at

### Configurações do evento

- id
- pix_key
- pix_qr_code_url
- updated_at

Ajuste o modelo se necessário para garantir integridade, evitar duplicação e manter um histórico coerente.

Utilize chaves estrangeiras, índices, restrições e relacionamentos adequados.

### Histórico de reservas

Uma reserva cancelada não deve necessariamente ser apagada fisicamente.

Preserve o histórico necessário para auditoria administrativa.

Entretanto, um produto poderá ter uma nova reserva após o cancelamento da anterior.

Garanta que exista no máximo uma reserva ativa por produto.

### Operação atômica

A reserva deverá ser implementada de maneira atômica no PostgreSQL.

Utilize uma função SQL/RPC ou mecanismo equivalente que:

- Receba o produto e a identificação privada.
- Valide a existência do produto.
- Verifique sua disponibilidade.
- Registre a reserva.
- Impeça duplicidade.
- Retorne um resultado claro para o frontend.

Não dependa apenas de verificações feitas no React.

A garantia de exclusividade deverá existir no banco de dados.

### Migrações

Crie arquivos SQL de migração para estruturar o banco.

As migrações deverão ser versionadas no repositório.

Inclua:

- Criação das tabelas.
- Chaves estrangeiras.
- Índices.
- Restrições.
- Funções SQL/RPC.
- Políticas RLS.
- Dados iniciais das categorias, se apropriado.

Documente como aplicar as migrações em um projeto Supabase novo.

---

# 8. Segurança e permissões

Esta parte é especialmente importante.

O projeto terá dados pessoais de convidados, como nome e telefone.

Configure Row Level Security (RLS) em todas as tabelas que exigirem proteção.

### Área pública

Visitantes não autenticados poderão:

- Consultar produtos ativos.
- Consultar categorias.
- Consultar links de lojas.
- Consultar o status de disponibilidade dos produtos.
- Criar reservas por meio da operação segura.
- Consultar e gerenciar suas próprias reservas por meio do identificador privado.
- Criar e gerenciar sua própria confirmação de presença por meio do identificador privado.

Visitantes não poderão:

- Consultar telefones de outros convidados.
- Consultar nomes de pessoas que reservaram produtos.
- Consultar a lista completa de convidados.
- Alterar reservas de outras pessoas.
- Alterar confirmações de outras pessoas.
- Executar operações administrativas.

### Área administrativa

Somente o administrador autenticado e autorizado poderá:

- Consultar dados completos dos convidados.
- Consultar telefones.
- Consultar quem reservou cada produto.
- Cadastrar, editar e excluir produtos.
- Gerenciar categorias.
- Configurar PIX.
- Consultar os indicadores do dashboard.

Não considere simplesmente esconder a rota `/admin` uma medida de segurança.

A autorização deverá existir no banco de dados por meio das políticas RLS e, quando necessário, funções SQL.

Não confie em valores enviados pelo cliente para identificar quem está autorizado a executar uma operação.

### Funções SQL

Se utilizar funções `SECURITY DEFINER`, configure cuidadosamente:

- `search_path` fixo.
- Permissões de execução.
- Validação de parâmetros.
- Acesso mínimo necessário.
- Prevenção de consultas indevidas.

Não exponha informações pessoais em funções públicas.

Não utilize a chave administrativa do Supabase no navegador.

### Administração

O cadastro administrativo deverá ser controlado fora da área pública.

Não disponibilize fluxo de criação de administradores para visitantes.

Documente como criar o primeiro administrador e como alterar sua senha.

---

# 9. Navegação e rotas

Organize as rotas sugeridas:

| Rota | Finalidade |
|---|---|
| `/` | Convite inicial |
| `/presentes` | Lista de presentes |
| `/admin` | Login e dashboard |
| `/admin/presentes` | Cadastro de produtos |
| `/admin/convidados` | Lista de convidados |
| `/admin/lista` | Reservas de presentes |

As rotas administrativas deverão ser protegidas.

Usuários não autenticados que tentarem acessar páginas administrativas deverão ser direcionados para o login.

Após autenticação, o administrador deverá conseguir navegar entre as páginas sem precisar fazer login novamente.

A navegação pública e a administrativa devem compartilhar a mesma aplicação, mas manter experiências visuais coerentes com suas finalidades.

---

# 10. Qualidade, experiência e tratamento de erros

A aplicação deverá apresentar feedback claro para todas as ações.

Exemplos:

- Presente reservado com sucesso.
- Presente acabou de ser reservado por outra pessoa.
- Reserva cancelada.
- Presença confirmada.
- Presença atualizada.
- Confirmação cancelada.
- Chave PIX copiada.
- Erro ao carregar produtos.
- Falha no envio de imagem.
- Erro de autenticação.
- Sessão administrativa expirada.

Não utilizar `alert()` como solução padrão de interface.

Utilize modais, notificações ou mensagens integradas ao design.

Implemente:

- Estados de carregamento.
- Estados vazios.
- Tratamento de erros.
- Validação de formulários.
- Prevenção de envio duplicado.
- Feedback visual das operações.
- Confirmação para ações destrutivas.

### Formulários

Telefone deverá aceitar DDD e número brasileiro.

Valide campos obrigatórios e apresente mensagens em português.

Não permita que campos obrigatórios sejam enviados vazios.

Não exija informações que não foram definidas como necessárias.

### Acessibilidade

Garanta:

- Contraste adequado.
- Navegação por teclado.
- Rótulos nos campos.
- Textos alternativos para imagens.
- Botões com estados claros.
- Foco visível.
- Modais acessíveis.

---

# 11. Testes e critérios de aceite

Não considere o projeto concluído apenas porque as telas estão bonitas ou porque o frontend compila.

Implemente e teste os principais fluxos.

### Testes da área pública

1. Abrir a home e visualizar as informações do evento.
2. Abrir o Google Maps pelo botão de localização.
3. Acessar a lista de presentes.
4. Filtrar produtos por categoria.
5. Abrir os links de lojas.
6. Reservar um produto.
7. Atualizar a página e verificar se o produto continua reservado.
8. Verificar se outro navegador não consegue reservar o mesmo produto.
9. Cancelar uma reserva pelo navegador que a criou.
10. Verificar se o produto volta a ficar disponível.
11. Confirmar presença.
12. Adicionar acompanhantes.
13. Alterar acompanhantes.
14. Cancelar confirmação de presença.
15. Copiar a chave PIX.
16. Visualizar o QR Code.

### Testes administrativos

1. Acessar `/admin` sem autenticação.
2. Verificar se o painel está protegido.
3. Fazer login.
4. Cadastrar um produto.
5. Editar um produto.
6. Excluir um produto quando permitido.
7. Criar e gerenciar categorias.
8. Fazer upload de imagem.
9. Cadastrar múltiplos links de lojas.
10. Consultar convidados.
11. Consultar reservas.
12. Alterar a chave PIX.
13. Alterar o QR Code.
14. Verificar os indicadores do dashboard.

### Testes de segurança

Verifique especialmente:

- Se um visitante consegue consultar telefones de terceiros.
- Se consegue consultar reservas de outras pessoas.
- Se consegue cancelar reservas de terceiros.
- Se consegue alterar RSVP de terceiros.
- Se consegue executar operações administrativas.
- Se consegue acessar dados privados utilizando apenas a chave pública do Supabase.
- Se a tentativa de reservar o mesmo produto simultaneamente é corretamente tratada.

Crie testes automatizados para as regras críticas sempre que possível, principalmente para reserva concorrente e autorização.

---

# 12. Organização e documentação do projeto

Crie um README.md contendo:

- Descrição do projeto.
- Tecnologias utilizadas.
- Pré-requisitos.
- Como instalar dependências.
- Como configurar o `.env`.
- Como criar o projeto no Supabase.
- Como aplicar as migrações.
- Como configurar o Storage.
- Como criar o administrador inicial.
- Como iniciar o projeto localmente.
- Como executar os testes.
- Como preparar o projeto para publicação futura.

Inclua também:

- `.env.example`
- Migrações SQL.
- Tipagens do banco, preferencialmente geradas pelo Supabase.
- Instruções de configuração do Supabase.
- Dados de exemplo somente se forem úteis para desenvolvimento.

Não utilizar dados fictícios como se fossem dados reais do evento.

Não preencher a aplicação com produtos ou convidados inventados na versão final.

---

# 13. Forma de execução do trabalho

Não tente implementar tudo de uma vez sem primeiro entender o projeto.

Siga estas etapas:

### Etapa 1 — Análise

- Inspecione todo o ZIP.
- Analise as telas.
- Identifique o que pode ser reaproveitado.
- Mapeie as páginas e componentes.
- Identifique dependências e limitações do código exportado.
- Apresente uma proposta de estrutura do projeto.

### Etapa 2 — Planejamento técnico

- Defina a estrutura de pastas.
- Modele o banco de dados.
- Planeje as políticas RLS.
- Planeje o mecanismo de identificação privada.
- Planeje a reserva atômica.
- Planeje a autenticação administrativa.
- Documente as decisões técnicas relevantes.

### Etapa 3 — Implementação da infraestrutura

- Configure React e TypeScript.
- Configure Tailwind.
- Configure Supabase.
- Crie as migrações.
- Configure as políticas de segurança.
- Configure Storage.
- Configure autenticação administrativa.

### Etapa 4 — Implementação da área pública

- Home.
- Lista de presentes.
- Filtros.
- Detalhes dos produtos.
- Reservas.
- Meus presentes.
- RSVP.
- PIX.

### Etapa 5 — Implementação administrativa

- Login.
- Dashboard.
- Cadastro de produtos.
- Gerenciamento de categorias.
- Lista de convidados.
- Lista de reservas.
- Configurações PIX.

### Etapa 6 — Testes e refinamento

- Teste os fluxos completos.
- Verifique a segurança.
- Corrija erros.
- Confira a responsividade.
- Compare as telas implementadas com o Stitch.
- Ajuste diferenças visuais.

### Etapa 7 — Entrega

Apresente:

- O que foi implementado.
- Como executar localmente.
- Como configurar o Supabase.
- Quais variáveis de ambiente são necessárias.
- Quais etapas ainda dependem de configuração manual.
- Quais testes foram executados e seus resultados.
- Eventuais limitações conhecidas.

---

# 14. Diretrizes finais

1. Preserve o visual do Stitch. Essa é uma prioridade do projeto.
2. Não simplifique funcionalidades já definidas.
3. Não invente requisitos que aumentem desnecessariamente a complexidade.
4. Não implemente checkout ou pagamento.
5. Não crie contas para convidados.
6. Não exija verificação de identidade.
7. Não exponha dados pessoais publicamente.
8. Não permita reservas duplicadas.
9. Não deixe credenciais administrativas no código.
10. Não utilize dados fictícios na aplicação final.
11. Não faça deploy nem configure domínio neste momento.
12. Mantenha o código organizado, tipado, documentado e fácil de manter.

Se encontrar uma decisão técnica que não esteja especificada, escolha a solução mais simples, segura e sustentável que respeite os requisitos definidos.

Se encontrar uma ambiguidade que possa alterar significativamente a arquitetura, a segurança ou a experiência do usuário, apresente a dúvida antes de tomar uma decisão irreversível.

**Resultado esperado:** um site de convite digital completo, bonito, responsivo e funcional para o Chá de Casa Nova de Bruno & Wdi, com lista de presentes, reservas, confirmação de presença, PIX e painel administrativo integrado ao Supabase.

O protótipo do Google Stitch é a referência visual oficial. O objetivo é evoluí-lo para um produto real, e não criar uma nova proposta visual.