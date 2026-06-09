const { makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const http = require('http');
const readline = require('readline');

// Serveur HTTP pour Render
http.createServer((req, res) => res.end('Bot actif')).listen(process.env.PORT || 3000);

const GROUPE = 'https://chat.whatsapp.com/KtcNrxJkTAeLCCVQWlyr9S';
const CHAINE = 'https://whatsapp.com/channel/0029Vb8ceNb0wajkQinq5L43';
const NUMERO_DEV = '2250103948563';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

async function connectBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info');

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    logger: require('pino')({ level: 'silent' }),
    browser: ['Ubuntu', 'Chrome', '20.0.04'],
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 10000
  });

  if (!sock.authState.creds.registered) {
    rl.question('► Entrer ton numéro WhatsApp : ', async (numero) => {
      await new Promise(r => setTimeout(r, 3000));
      const code = await sock.requestPairingCode(numero.trim());
      console.log('\n╔══════════════════════════════╗');
      console.log('║     TON CODE PAIRING :       ║');
      console.log('║      ' + code + '              ║');
      console.log('╚══════════════════════════════╝');
      console.log('→ WhatsApp > Appareils connectés > Code');
    });
  }

  sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      console.log('[✓] Bot connecté !');
      const jid = sock.user.id;
      await sock.sendMessage(jid, {
        text: '🤖 *DANNYXDEVIS BOT*\n\n✅ Bot connecté !\n🕐 ' + new Date().toLocaleString() + '\n\nTape *menu* pour voir les commandes'
      });
    } else if (connection === 'close') {
      const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode;
      if (statusCode !== DisconnectReason.loggedOut) {
        setTimeout(connectBot, 10000);
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message) return;
    const from = msg.key.remoteJid;
    const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').toLowerCase().trim();

    if (text === 'menu') {
      await sock.sendMessage(from, {
        image: { url: 'https://i.imgur.com/3ZnQYLB.png' },
        caption:
`🤖 *DANNYXDEVIS BOT — MENU*

1️⃣ *développeur* — Contacter le dev
2️⃣ *galerie* — Voir les photos
3️⃣ *groupe* — Rejoindre le groupe
4️⃣ *chanel* — Rejoindre la chaîne
5️⃣ *devis* — Demander un devis

_Tape la commande de ton choix_`
      });
    } else if (text === 'développeur' || text === 'developpeur') {
      await sock.sendMessage(from, {
        text: '👨‍💻 *DÉVELOPPEUR*\n\n📱 Numéro : +' + NUMERO_DEV + '\n\n_Contacte-moi directement_'
      });
    } else if (text === 'galerie') {
      await sock.sendMessage(from, {
        text: '🖼️ *GALERIE*\n\n_Photos bientôt disponibles..._'
      });
    } else if (text === 'groupe') {
      await sock.sendMessage(from, {
        text: '👥 *GROUPE WHATSAPP*\n\n🔗 Rejoins ici :\n' + GROUPE
      });
    } else if (text === 'chanel' || text === 'chaîne') {
      await sock.sendMessage(from, {
        text: '📢 *CHAÎNE WHATSAPP*\n\n🔗 Suis ici :\n' + CHAINE
      });
    } else if (text === 'devis') {
      await sock.sendMessage(from, {
        text: '💼 *DEVIS & SERVICES*\n\n🔧 Développement bot WhatsApp\n🎨 Interface Termux custom\n🤖 Automatisation\n\n📩 Contacte le dev !\n👨‍💻 +' + NUMERO_DEV
      });
    }
  });

  sock.ev.on('creds.update', saveCreds);
}

connectBot();
