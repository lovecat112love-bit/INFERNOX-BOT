require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  PermissionsBitField,
  AuditLogEvent,
  ActivityType
} = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

const TOKEN = process.env.TOKEN;
let OWNER_ROLE_ID = '1364487554107445269';

const channelCreateCount = new Map();

client.once('ready', () => {

  console.log(`${client.user.tag} ออนไลน์แล้ว`);

  client.user.setActivity('🛡️ INFERNOX SECURITY', {
    type: ActivityType.Watching
  });

});

// เช็คยศ Owner
function hasOwnerRole(member) {
  return member.roles.cache.has(OWNER_ROLE_ID);
}

client.on('messageCreate', async (message) => {

  if (message.author.bot) return;

  // กัน @everyone
  if (message.content.includes('@everyone')) {

    if (!hasOwnerRole(message.member)) {

      await message.delete();

      return message.channel.send(
        `🚫 ${message.author} ห้ามใช้ @everyone`
      );

    }
  }

  // กันลิงก์
  const regex = /(https?:\/\/[^\s]+)/g;

  if (regex.test(message.content)) {

    if (!hasOwnerRole(message.member)) {

      await message.delete();

      return message.channel.send(
        `🔗 ${message.author} ห้ามส่งลิงก์`
      );

    }
  }

  // ล็อคห้อง
  if (message.content === '!lock') {

    if (!hasOwnerRole(message.member)) {
      return message.reply('❌ ไม่มีสิทธิ์');
    }

    await message.channel.permissionOverwrites.edit(
      message.guild.roles.everyone,
      {
        SendMessages: false
      }
    );

    message.channel.send('🔒 ล็อคห้องแล้ว');

  }

  // ปลดล็อค
  if (message.content === '!unlock') {

    if (!hasOwnerRole(message.member)) {
      return message.reply('❌ ไม่มีสิทธิ์');
    }

    await message.channel.permissionOverwrites.edit(
      message.guild.roles.everyone,
      {
        SendMessages: true
      }
    );

    message.channel.send('🔓 ปลดล็อคแล้ว');

  }

  // ตั้งยศ Owner
  if (message.content.startsWith('!setowner')) {

    if (!message.member.permissions.has(
      PermissionsBitField.Flags.Administrator
    )) {
      return message.reply('❌ ต้องเป็นแอดมิน');
    }

    const role = message.mentions.roles.first();

    if (!role) {
      return message.reply('❌ กรุณาแท็กยศ');
    }

    OWNER_ROLE_ID = role.id;

    message.channel.send(
      `✅ ตั้งยศ Owner เป็น ${role}`
    );

  }

  // แบนสมาชิก
  if (message.content.startsWith('!ban')) {

    if (!hasOwnerRole(message.member)) {
      return message.reply('❌ ไม่มีสิทธิ์');
    }

    const member = message.mentions.members.first();

    if (!member) {
      return message.reply('❌ กรุณาแท็กคน');
    }

    await member.ban({
      reason: 'ถูกแบนโดย INFERNOX'
    });

    message.channel.send(
      `🔨 แบน ${member.user.tag} แล้ว`
    );

  }

  // เตะสมาชิก
  if (message.content.startsWith('!kick')) {

    if (!hasOwnerRole(message.member)) {
      return message.reply('❌ ไม่มีสิทธิ์');
    }

    const member = message.mentions.members.first();

    if (!member) {
      return message.reply('❌ กรุณาแท็กคน');
    }

    await member.kick();

    message.channel.send(
      `👢 เตะ ${member.user.tag} แล้ว`
    );

  }

  // ล้างข้อความ
  if (message.content.startsWith('!clear')) {

    if (!hasOwnerRole(message.member)) {
      return message.reply('❌ ไม่มีสิทธิ์');
    }

    const args = message.content.split(' ');
    const amount = parseInt(args[1]);

    if (!amount) {
      return message.reply('❌ ใส่จำนวน');
    }

    await message.channel.bulkDelete(amount);

    message.channel.send(
      `🧹 ลบ ${amount} ข้อความแล้ว`
    );

  }

});

// กันสร้างห้องรัว
client.on('channelCreate', async (channel) => {

  const logs = await channel.guild.fetchAuditLogs({
    limit: 1,
    type: AuditLogEvent.ChannelCreate
  });

  const entry = logs.entries.first();

  if (!entry) return;

  const userId = entry.executor.id;

  const member = await channel.guild.members.fetch(userId);

  if (hasOwnerRole(member)) return;

  const count = channelCreateCount.get(userId) || 0;

  channelCreateCount.set(userId, count + 1);

  if (count + 1 >= 3) {

    await member.ban({
      reason: 'Anti Nuke System'
    });

    console.log(`${member.user.tag} ถูกแบน`);

    channelCreateCount.delete(userId);

  }

  setTimeout(() => {
    channelCreateCount.delete(userId);
  }, 10000);

});

// กันลบห้อง
client.on('channelDelete', async (channel) => {

  const logs = await channel.guild.fetchAuditLogs({
    limit: 1,
    type: AuditLogEvent.ChannelDelete
  });

  const entry = logs.entries.first();

  if (!entry) return;

  const member = await channel.guild.members.fetch(
    entry.executor.id
  );

  if (hasOwnerRole(member)) return;

  await member.ban({
    reason: 'ลบห้องโดยไม่ได้รับอนุญาต'
  });

  console.log(`${member.user.tag} ลบห้อง`);

});

// กันลบยศ
client.on('roleDelete', async (role) => {

  const logs = await role.guild.fetchAuditLogs({
    limit: 1,
    type: AuditLogEvent.RoleDelete
  });

  const entry = logs.entries.first();

  if (!entry) return;

  const member = await role.guild.members.fetch(
    entry.executor.id
  );

  if (hasOwnerRole(member)) return;

  await member.ban({
    reason: 'ลบยศโดยไม่ได้รับอนุญาต'
  });

  console.log(`${member.user.tag} ลบยศ`);

});

client.login(TOKEN);
