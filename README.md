# Guilda das Dimensões

Protótipo de RPG em pixel art para navegador. A campanha pode ser jogada em solo com aliados recrutados ou em salas cooperativas para até quatro jogadores.

## Jogar localmente

Requer Node.js 24 ou superior.

```sh
npm ci
npm start
```

Abra http://localhost:8787. Na guia **Guilda**, aceite um contrato e entre no portal. Use **WASD** ou as setas para andar. Selecione inimigos e itens clicando no mapa ou na lista à direita. A saída para a próxima sala fica a leste.

Para jogar com amigos, abra **Party online**, crie uma sala e compartilhe o código. Todos precisam acessar o mesmo endereço do servidor. O anfitrião entra no portal pela Guilda, e os demais viajam com ele. Em solo, **Party online** também dá acesso ao recrutamento e à escolha de subclasse.

## Execução e dados

O servidor usa WebSocket e persiste perfis no SQLite local em `data/guilda.sqlite`. Salas e expedições ativas sobrevivem a reconexões enquanto o processo continua rodando. São encerradas se o servidor reiniciar. O perfil é associado ao navegador que iniciou a sessão.

`PORT`, `GUILDA_HOST` e `GUILDA_DATA` permitem alterar porta, endereço de escuta e diretório de dados. Para hospedar em um endereço HTTPS, encaminhe também a rota WebSocket `/play` para o mesmo processo.

```sh
npm test
```

[Desenho do jogo](docs/superpowers/specs/2026-11-30-guilda-das-dimensoes.md)
