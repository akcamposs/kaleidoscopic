// Kaleidoscopic: mensagens-padrão de WhatsApp do CRM, duas por etapa.
// Campos {nome}, {empresa}, {dor} e {origem} são preenchidos sozinhos.
// O texto editado pelo CRM fica salvo no banco (config "mensagens"); este arquivo guarda os originais.
window.K_TPL = {
novo: [
 { k: 'novo1', t: 'Primeiro contato', w: 'no mesmo dia', m: `Oi, {nome}! Tudo bem? Aqui é a Ana, da Kaleidoscopic.

Que bom que você chegou até a gente pelo {origem}. Me conta: hoje, o que mais está travando a {empresa}? Atrair clientes, vender mais, atender melhor ou organizar a casa?

Pode responder do seu jeito, até por áudio.` },
 { k: 'novo2', t: 'Retomar o contato', w: 'após 2 dias', m: `Oi, {nome}! Passando por aqui de novo, sem pressa.

Se fizer sentido, a gente marca 15 minutos essa semana pra eu entender o momento da {empresa} e te dizer, com sinceridade, se e como a Kaleidoscopic pode ajudar. Qual dia fica melhor pra você?` }],
conversa: [
 { k: 'conv1', t: 'Convite para o Raio-K', w: 'depois de entender a dor', m: `{nome}, obrigada por me contar sobre {dor}.

Acho que o melhor primeiro passo é o Raio-K: em 7 dias eu olho a {empresa} inteira, do anúncio ao pós-venda (marca, redes, site, atendimento e processo de vendas). No fim você recebe um mapa claro com o que está funcionando, o que está travando e as 3 prioridades para agir primeiro.

Posso te explicar como funciona?` },
 { k: 'conv2', t: 'Marcar a conversa', w: '', m: `Perfeito, {nome}! Pra começar, preciso de uma conversa de 30 minutos com você, por vídeo ou ligação.

Prefere no começo da semana ou no fim? De manhã ou à tarde? Eu me organizo pelo seu horário.` }],
raiok: [
 { k: 'raio1', t: 'Início do diagnóstico', w: 'dia 1', m: `Começamos o Raio-K da {empresa}, {nome}!

Pra eu enxergar tudo, me manda quando puder:
- link do site e do Instagram
- prints dos insights do Instagram dos últimos 30 dias
- como um cliente chega e fecha com vocês hoje, passo a passo
- 3 concorrentes ou marcas que você admira

Em 7 dias te apresento o resultado.` },
 { k: 'raio2', t: 'Entrega do resultado', w: 'dia 7', m: `{nome}, o Raio-K da {empresa} está pronto!

Separei o que já funciona, o que está travando e as 3 prioridades para os próximos 90 dias. Quero te apresentar ao vivo, em 30 minutos, pra você tirar todas as dúvidas. Quando fica bom pra você?` }],
proposta: [
 { k: 'prop1', t: 'Envio da proposta', w: '', m: `{nome}, acabei de te enviar a proposta da {empresa}.

Ela nasce direto do que encontramos no diagnóstico, então cada item resolve algo que a gente viu junto. Dá uma olhada com calma e me diz o que achou. Se surgir dúvida, eu explico por áudio ou ligação, como preferir.` },
 { k: 'prop2', t: 'Retomar a proposta', w: 'após 3 dias', m: `Oi, {nome}! Conseguiu ver a proposta?

Se algo não encaixou no momento da {empresa}, me fala. Dá pra ajustar escopo, etapas ou prazo para fazer sentido pra você.` }],
negociacao: [
 { k: 'neg1', t: 'Proposta em etapas', w: '', m: `Entendi, {nome}. Que tal a gente começar pelo que traz resultado mais rápido para a {empresa} e ampliar depois, quando os números aparecerem?

Assim você investe com segurança e vê o retorno antes de dar o próximo passo. Posso te mandar essa versão?` },
 { k: 'neg2', t: 'Fechamento', w: '', m: `Ficou tudo certo do seu lado, {nome}?

Se sim, te envio o contrato hoje e já reservo a data do nosso encontro de início. A Kaleidoscopic está pronta pra começar com a {empresa}!` }],
fechado: [
 { k: 'fec1', t: 'Boas-vindas', w: 'no dia da assinatura', m: `Que alegria ter a {empresa} com a gente, {nome}!

Agora somos um time. Nos próximos dias:
1. Encontro de início, pra alinharmos metas e prioridades
2. Organização dos acessos e materiais
3. Plano dos primeiros 30 dias

Qualquer coisa, este é o seu canal direto comigo.` },
 { k: 'fec2', t: 'Pedido de acessos', w: 'dia 1', m: `{nome}, pra começarmos com tudo, preciso de:
- logo e arquivos da marca (o que você tiver)
- acesso ao Instagram e ao Meta Business
- acesso ao site e ao Google
- quem aprova os materiais do lado de vocês

Se ficar mais fácil, a gente faz isso junto numa chamada rápida.` }],
execucao: [
 { k: 'exe1', t: 'Relatório do mês', w: 'todo mês', m: `{nome}, o Relatório Caleidoscópio da {empresa} deste mês está pronto!

Nele você vê o que fizemos, o que os números mostram e o que vem a seguir. Te mando o link e, se quiser, conversamos 15 minutos sobre ele.` },
 { k: 'exe2', t: 'Como estamos indo?', w: 'a cada 45 dias', m: `Oi, {nome}! Passando pra saber como você está se sentindo com o nosso trabalho até aqui.

Tem algo que a gente pode fazer melhor ou alguma prioridade nova na {empresa}? Sua resposta guia os próximos passos.` }],
renovacao: [
 { k: 'ren1', t: 'Renovação', w: '30 dias antes do fim', m: `{nome}, nosso ciclo com a {empresa} está chegando ao fim e quero te mostrar tudo o que conquistamos juntos.

Também preparei uma proposta para o próximo ciclo, com os próximos degraus de crescimento. Podemos marcar 30 minutos essa semana?` },
 { k: 'ren2', t: 'Pedido de indicação', w: 'depois de um bom resultado', m: `{nome}, fico muito feliz com o que construímos com a {empresa}.

Se você conhece alguém que também quer organizar o marketing e as vendas, eu adoraria a indicação. Pode me passar o contato ou encaminhar esta mensagem, que eu cuido do resto com todo carinho.` }],
perdido: [
 { k: 'per1', t: 'Porta aberta', w: 'ao encerrar', m: `Tudo bem, {nome}, entendo totalmente. Obrigada pela conversa e pela confiança.

Se o momento mudar, é só me chamar por aqui. Enquanto isso, sigo compartilhando dicas no @agenciakaleidoscopic que podem ajudar a {empresa}.` },
 { k: 'per2', t: 'Reativação', w: 'após 90 dias', m: `Oi, {nome}! Faz um tempinho que conversamos e lembrei da {empresa}.

Como andam as coisas por aí? Se aquele desafio de {dor} ainda estiver na mesa, posso te mostrar uma ideia nova que tive. Sem compromisso.` }],
};
