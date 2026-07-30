require('dotenv').config();
const { Client, GatewayIntentBits, Partials, EmbedBuilder } = require('discord.js');
const OpenAI = require("openai");

const openrouter = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ],
  partials: [Partials.Channel, Partials.Message]
});

const PREFIX = process.env.PREFIX || '!';
const BOT_NAME = process.env.BOT_NAME || 'Anton';

const SYSTEM_PROMPT = 'You are ' + BOT_NAME + ', a friendly and helpful AI assistant in a Discord group chat. Answer questions accurately and concisely. Be warm, casual, and sometimes funny. Keep answers short unless more detail is needed. Use emojis occasionally.';

const GREETINGS = [
  'Hey! How can I help you?',
  'Hi there! What can I do for you?',
  'Yo! What is up?',
  'Hey! Need help with something?'
];

function isGreetingOnly(text) {
  var greetings = ['hi', 'hello', 'hey', 'yo', 'sup', 'howdy', 'hola', 'salam', 'assalam'];
  var cleaned = text.replace(/<@!?\d+>/g, '').trim().toLowerCase();
  return greetings.some(function(g) {
    return cleaned === g || cleaned === g + '!' || cleaned === g + '.';
  });
}

async function askAI(question, userName) {
  try {
    const completion = await openrouter.chat.completions.create({
      model: "openai/gpt-oss-20b:free",
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT
        },
        {
          role: "user",
          content: `${userName}: ${question}`
        }
      ],
      max_tokens: 300,
      temperature: 0.7
    });

    return completion.choices[0].message.content;

  } catch (err) {
    console.error(err);
    return "❌ AI is currently unavailable.";
  }
}

client.once('clientReady', function() {
  console.log('Anton is online and ready!');
});

client.on('messageCreate', async function(message) {
  if (message.author.bot) return;

  if (message.mentions.has(client.user)) {
    var cleanedText = message.content.replace(/<@!?\d+>/g, '').trim();
    if (!cleanedText || isGreetingOnly(cleanedText)) {
      await message.reply(GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);
      return;
    }
    await message.channel.sendTyping();
    var aiReply = await askAI(cleanedText, message.author.username);
    await message.reply(aiReply);
    return;
  }

  if (!message.content.startsWith(PREFIX)) return;

  var args = message.content.slice(PREFIX.length).trim().split(/\s+/);
  var command = args.shift().toLowerCase();

  if (command === 'ping') {
    await message.reply('Pong! Latency: ' + client.ws.ping + 'ms');
  }

  else if (command === 'help') {
    var embed = new EmbedBuilder()
      .setTitle('Anton Bot Commands')
      .setColor(0x5865f2)
      .addFields(
        { name: '@mention + question', value: 'Ask me anything with AI!' },
        { name: '!ask <question>', value: 'Ask without mentioning' },
        { name: '!ping', value: 'Check bot speed' },
        { name: '!hello', value: 'Get a greeting' },
        { name: '!roll', value: 'Roll a dice 1-6' },
        { name: '!8ball <question>', value: 'Magic 8-ball' },
        { name: '!choose a | b | c', value: 'I pick for you' },
        { name: '!members', value: 'Member count' },
        { name: '!joke', value: 'Hear a joke' },
        { name: '!fact', value: 'Random fun fact' },
        { name: '!translate <lang> <text>', value: 'Translate text' },
        { name: '!weather <city>', value: 'Weather info' },
        { name: '!define <word>', value: 'Word definition' },
        { name: '!poll <q> | <opt1> | <opt2>', value: 'Create a poll' }
      )
      .setFooter({ text: 'Powered by OpenRouter AI' });
    await message.reply({ embeds: [embed] });
  }

  else if (command === 'hello') {
    await message.reply(GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);
  }

  else if (command === 'ask') {
    if (!args.length) {
      await message.reply('Ask me something! Example: !ask what is the biggest animal in the world?');
      return;
    }
    await message.channel.sendTyping();
    var reply = await askAI(args.join(' '), message.author.username);
    await message.reply(reply);
  }

  else if (command === 'roll') {
    var dice = Math.floor(Math.random() * 6) + 1;
    await message.reply('You rolled a ' + dice + '!');
  }

  else if (command === '8ball') {
    if (!args.length) {
      await message.reply('Ask the 8-ball a question!');
      return;
    }
    var answers = ['Yes!', 'No!', 'Maybe...', 'Definitely!', 'I doubt it.', 'Ask again later.', 'Without a doubt!', 'Very doubtful.', 'Absolutely!', 'Nope.'];
    await message.reply(answers[Math.floor(Math.random() * answers.length)]);
  }

  else if (command === 'choose') {
    var opts = args.join(' ').split('|').map(function(o) { return o.trim(); }).filter(Boolean);
    if (opts.length < 2) {
      await message.reply('Give at least 2 options: !choose pizza | burger | sushi');
      return;
    }
    await message.reply('I choose: ' + opts[Math.floor(Math.random() * opts.length)]);
  }

  else if (command === 'members') {
    await message.reply('This server has ' + message.guild.memberCount + ' members!');
  }

  else if (command === 'joke') {
    var jokes = [
      'Why did the scarecrow win an award? He was outstanding in his field!',
      'Why do not scientists trust atoms? Because they make up everything!',
      'What do you call a fake noodle? An impasta!',
      'Why did the math book look sad? It had too many problems!',
      'Why do not programmers like nature? Too many bugs!'
    ];
    await message.reply(jokes[Math.floor(Math.random() * jokes.length)]);
  }

  else if (command === 'fact') {
    var facts = [
      'Octopuses have three hearts and blue blood!',
      'Honey never spoils - archaeologists found 3000 year old honey still edible!',
      'Sharks are older than trees - sharks 400M years old, trees 350M!',
      'A day on Venus is longer than its year!',
      'Your brain uses 20% of your body energy even at rest!'
    ];
    await message.reply(facts[Math.floor(Math.random() * facts.length)]);
  }

  else if (command === 'translate') {
    if (args.length < 2) {
      await message.reply('Example: !translate spanish hello how are you');
      return;
    }
    var lang = args[0];
    var text = args.slice(1).join(' ');
    await message.channel.sendTyping();
    var translated = await askAI('Translate to ' + lang + ', output only the translation: "' + text + '"', 'Translator');
    await message.reply(lang + ': ' + translated);
  }

  else if (command === 'weather') {
    if (!args.length) {
      await message.reply('Example: !weather Dhaka');
      return;
    }
    await message.channel.sendTyping();
    var weather = await askAI('Give a brief weather summary for ' + args.join(' ') + '. If no real-time data available, give general climate info.', 'WeatherBot');
    await message.reply(weather);
  }

  else if (command === 'define') {
    if (!args.length) {
      await message.reply('Example: !define photosynthesis');
      return;
    }
    await message.channel.sendTyping();
    var def = await askAI('Define "' + args.join(' ') + '" simply in 2-3 sentences.', 'Dictionary');
    await message.reply(args.join(' ') + ': ' + def);
  }

  else if (command === 'poll') {
    var parts = args.join(' ').split('|').map(function(p) { return p.trim(); }).filter(Boolean);
    if (parts.length < 3) {
      await message.reply('Example: !poll Pizza or Burger? | Pizza | Burger');
      return;
    }
    var question = parts[0];
    var options = parts.slice(1);
    var emojiList = ['🇦', '🇧', '🇨', '🇩', '🇪', '🇫'];
    var pollEmbed = new EmbedBuilder()
      .setTitle('Poll: ' + question)
      .setColor(0x5865f2)
      .addFields(options.map(function(opt, i) {
        return { name: emojiList[i] + ' ' + opt, value: 'Vote by reacting!', inline: true };
      }))
      .setFooter({ text: 'Poll by ' + message.author.username });
    var pollMsg = await message.reply({ embeds: [pollEmbed] });
    for (var i = 0; i < options.length; i++) {
      await pollMsg.react(emojiList[i]);
    }
  }

  else {
    await message.reply('Unknown command. Type !help to see all commands!');
  }
});

client.on('guildMemberAdd', function(member) {
  var ch = member.guild.systemChannel;
  if (ch) {
    ch.send('Welcome <@' + member.user.id + '> to the server! Type !help to see what I can do.');
  }
});

client.login(process.env.DISCORD_TOKEN);
