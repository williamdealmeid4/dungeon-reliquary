# Protótipo web cooperativo — plano de implementação

**Objetivo:** entregar a campanha jogável em pixel art com todos os sistemas descritos no [desenho do jogo](../specs/2026-11-30-guilda-das-dimensoes.md).

**Arquitetura proposta:** cliente 2D em Canvas com menus HTML, regras compartilhadas em TypeScript e servidor responsável pelo estado das salas, compras, capturas, recompensas e combate. O navegador envia comandos via WebSocket e recebe o resultado validado. O progresso individual fica em armazenamento persistente. O servidor também pode rodar localmente para testar e será separado da renderização para permitir empacotamento desktop futuro.

## 1. Regras e conteúdo

- [ ] Definir `src/shared/content.ts` para dimensões, salas, missões, itens, chefes, 51 espécies, seis classes, 18 subclasses e as 72 habilidades. Cada espécie tem uma origem disponível e cada habilidade tem um efeito e condição concretos.
- [ ] Implementar `applyCommand(state, actorId, command)` em `src/shared/game.ts` para inventário, equipamentos, consumíveis, recompensas, missões, rank, fama e recrutas. Interações recusadas devolvem o estado original e um motivo.
- [ ] Verificar unicidade das espécies, chefes separados, quatro habilidades por subclasse, sequência dos seis portais e acesso ao Dragão de Escória apenas pelo ovo no ninho.
- [ ] Exercitar inventário cheio, bolsa de 30 slots, depósito e retirada do baú e retorno após derrota com itens e capturas intactos.

## 2. Expedições e batalha

- [ ] Implementar em `src/shared/expedition.ts` movimento, colisão e interações das salas, golpes em tempo real contra inimigos elegíveis, turnos, seleção de alvos, ativas, passivas e efeitos dos chefes.
- [ ] Implementar em `src/shared/collection.ts` ovos, filhotes, incubação, barra de doma com dificuldade por espécie e captura por item. O resultado de cada ovo é fixado uma vez ao recolher.
- [ ] Verificar que o mesmo inimigo fraco pode ser enfrentado pelos dois modos, que passivas disparam sem comando manual e que aliados só atuam no próprio turno.
- [ ] Verificar sucessos e falhas de doma, consumo de isca, incubação após reabrir o jogo e retorno da party quando todos caírem.

## 3. Servidor e salas privadas

- [ ] Criar `src/server/index.ts` para servir o cliente e administrar sessões. Criar `src/server/rooms.ts` para criar e entrar em salas por código, sincronizar movimentos e turnos, limitar a party a quatro e permitir reconexão.
- [ ] Criar `src/server/profiles.ts` para persistir progresso individual e registrar cada recompensa uma vez, mesmo em caso de retransmissão ou reconexão.
- [ ] Testar com quatro sessões distintas. O quinto jogador recebe erro. Cada sessão controla apenas o próprio explorador. Sair no próprio turno permite que os demais continuem e reconectar restaura o controle.
- [ ] Testar dois jogadores com missões diferentes. Cada um recebe crédito quando satisfaz seus próprios pré-requisitos.

## 4. Cliente e campanha completa

- [ ] Criar `src/client/index.html`, `src/client/main.ts` e `src/client/pixel-art.ts` para entrada solo e coop, guilda, taverna, base, exploração e leitura de estado de batalha. Dar identidade visual a cada dimensão e seus chefes.
- [ ] Expor quadro de missões, recrutamento, portais, troca de equipamento, baú, incubadora, coleção e companheiros ativos nos fluxos normais de jogo.
- [ ] Percorrer a campanha do início ao Inferno. Verificar chefes, recompensas raras, abertura dos portais, derrotas e retomada. Verificar coop em navegadores separados e acesso por URL de teste.
- [ ] Entregar instruções para executar o jogo localmente e o endereço de teste quando a hospedagem puder ser verificada.
