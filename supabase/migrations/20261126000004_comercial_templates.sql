-- Modelos de mensagem por produto e etapa.
-- Campos: {nome} {negocio} {vendedor} {material} {link_previa} {valor}
-- Quando o lead vem do Google Maps, {nome} fica vazio e o texto se ajusta ("Oi, tudo bem?").

insert into comercial.message_templates (slug, name, product_id, segment, stage_id, position, body) values
-- Givance Agente --------------------------------------------------------------
('agente_abordagem', 'Abordagem', 'agente', null, 'novo', 1,
 'Oi, {nome}, tudo bem? Aqui é o {vendedor}, da Givance Tech, de Brasília. A gente ajuda clínicas e escritórios a não perder cliente que chama no WhatsApp à noite ou no fim de semana: um atendente com IA responde na hora, registra tudo e entrega o contato pronto para agendar. Posso te mostrar funcionando no celular em 15 minutos?'),
('agente_followup', 'Follow-up', 'agente', null, 'contato_feito', 2,
 'Oi, {nome}! Passando para saber se faz sentido a gente conversar 15 minutos sobre o atendimento do {negocio} no WhatsApp. Tenho horário amanhã de manhã ou à tarde, qual fica melhor?'),
('agente_material', 'Material depois da reunião', 'agente', null, 'reuniao', 3,
 'Oi, {nome}! Obrigado pela conversa. Como combinamos, segue o material com tudo que mostrei: {material}. Para começar o teste grátis de 7 dias, só preciso de 30 minutos com vocês para configurar o agente com as informações do {negocio}.'),
('agente_teste', 'Meio do teste', 'agente', null, 'teste', 4,
 'Oi, {nome}! Como está o teste do agente no {negocio}? Já deu para ver as conversas no painel? Se quiser ajustar alguma resposta, me fala que eu configuro hoje.'),
('agente_proposta', 'Proposta', 'agente', null, 'proposta_enviada', 5,
 'Oi, {nome}! O teste termina amanhã. Para continuar com o agente no {negocio}, o plano fica {valor}, sem fidelidade. Posso deixar tudo ativo sem interrupção?'),

-- Givance Estoque -------------------------------------------------------------
('estoque_abordagem', 'Abordagem', 'estoque', null, 'novo', 1,
 'Oi, {nome}, tudo bem? Aqui é o {vendedor}, da Givance Tech. A gente tem um controle de estoque que funciona por foto: tira foto da nota fiscal e a entrada está feita, registra perda com foto e o dono vê o saldo no celular. Muito restaurante usa caderno ou planilha e perde dinheiro sem ver. Posso te mostrar em 15 minutos?'),
('estoque_followup', 'Follow-up', 'estoque', null, 'contato_feito', 2,
 'Oi, {nome}! Conseguiu ver minha mensagem sobre o estoque do {negocio}? Posso passar aí rapidinho ou mostrar por vídeo, como preferir.'),
('estoque_proposta', 'Proposta', 'estoque', null, 'proposta_enviada', 3,
 'Oi, {nome}! Para o {negocio}, o plano que encaixa é {valor}, com app e WhatsApp. Posso deixar a conta pronta hoje para vocês começarem pela próxima nota fiscal?'),

-- Givance Social --------------------------------------------------------------
('social_abordagem', 'Abordagem', 'social', null, 'novo', 1,
 'Oi, {nome}, tudo bem? Aqui é o {vendedor}, da Givance Tech. Vi o Instagram do {negocio} e gostei das peças. A gente tem uma ferramenta que monta o planejamento do mês e cria os posts e carrosséis com as fotos da própria loja, e nada é publicado sem a sua aprovação. Posso te mandar um exemplo feito com as suas fotos?'),
('social_followup', 'Follow-up', 'social', null, 'contato_feito', 2,
 'Oi, {nome}! Preparei uma ideia de semana de posts para o {negocio}. Quer que eu te mostre por aqui mesmo?'),
('social_proposta', 'Proposta', 'social', null, 'proposta_enviada', 3,
 'Oi, {nome}! Para manter o Instagram do {negocio} postando toda semana, o plano fica {valor}. Começamos esta semana?'),

-- Site e landing page ---------------------------------------------------------
('site_abordagem', 'Abordagem', 'site', null, 'novo', 1,
 'Oi, {nome}, tudo bem? Aqui é o {vendedor}, da Givance Tech, de Brasília. Encontrei o {negocio} no Google Maps e vi que vocês ainda não têm site. Hoje muita gente procura no Google antes de chamar no WhatsApp. Posso montar uma prévia gratuita de como ficaria o site de vocês, com botão direto para o WhatsApp? Sem compromisso.'),
('site_previa', 'Envio da prévia', 'site', null, 'reuniao', 2,
 'Oi, {nome}! Montei a prévia do site do {negocio}: {link_previa}. Dá uma olhada com calma e me diz o que achou.'),
('site_proposta', 'Proposta', 'site', null, 'proposta_enviada', 3,
 'Oi, {nome}! Para colocar o site do {negocio} no ar, com domínio e ajustes inclusos, o investimento fica {valor}. Posso seguir?'),

-- Sistema sob medida ----------------------------------------------------------
('sob_medida_abordagem', 'Abordagem', 'sob_medida', null, 'novo', 1,
 'Oi, {nome}, tudo bem? Aqui é o {vendedor}, da Givance Tech. A gente desenvolve sistemas sob medida para a operação de empresas daqui do DF, como controle de pedidos, entregas e estoque. Vocês ainda controlam alguma parte do {negocio} em planilha ou caderno? Se sim, posso entender como funciona e te mostrar o que dá para automatizar.'),

-- Para todos os produtos ------------------------------------------------------
('geral_confirmar_reuniao', 'Confirmar reunião', null, null, 'reuniao', 90,
 'Oi, {nome}! Confirmando nossa conversa. Qualquer imprevisto, me avisa por aqui que a gente remarca.'),
('geral_retomar', 'Retomar contato', null, null, null, 91,
 'Oi, {nome}, tudo bem? Faz um tempo que a gente conversou sobre o {negocio}. Mudou alguma coisa por aí? Se fizer sentido, retomo de onde paramos.');
