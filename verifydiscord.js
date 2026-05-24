const {
    Client,
    GatewayIntentBits,
    Events,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ActivityType
} = require("discord.js");

const express = require("express");
const bodyParser = require("body-parser");
const fs = require("fs");

const app = express();

app.use(bodyParser.urlencoded({
    extended: true
}));

app.use(bodyParser.json());

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers
    ]
});

// ================= CONFIG =================

const TOKEN = process.env.TOKEN;

// ================= DATABASE =================

if (!fs.existsSync("./servers.json")) {

    fs.writeFileSync(
        "./servers.json",
        "[]"
    );

}

let SERVERS =
JSON.parse(

    fs.readFileSync(
        "./servers.json"
    )

);

// ================= VERIFIED COUNT =================

const VERIFIED_COUNT = {
    count: 0
};

// ================= READY =================

client.once(Events.ClientReady, async () => {

    console.log(`
========================================
${client.user.tag} ONLINE
========================================
`);

    // ================= VERIFIED COUNT =================

    for (
        const guild
        of client.guilds.cache.values()
    ) {

        const data =
        SERVERS.find(
            s =>
            s.serverId === guild.id
        );

        if (!data) continue;

        const role =
        guild.roles.cache.get(
            data.roleId
        );

        if (!role) continue;

        VERIFIED_COUNT.count +=
        role.members.size;

    }

    // ================= STATUS =================

    function updateStatus() {

        const statuses = [

            `👥 ${VERIFIED_COUNT.count} VERIFIED`,

            `🔐 VERIFY SYSTEM`,

            `💎 ATLAS FAM`

        ];

        const random =
        statuses[
            Math.floor(
                Math.random() *
                statuses.length
            )
        ];

        client.user.setPresence({

            activities: [{

                name: random,

                type:
                ActivityType.Watching

            }],

            status: "online"

        });

    }

    updateStatus();

    setInterval(
        updateStatus,
        10000
    );

    // ================= EMBED =================

    const embed =
    new EmbedBuilder()

    .setColor("#5865F2")

    .setTitle(
        "🔐 ATLAS FAM VERIFY"
    )

    .setDescription(`
> ยินดีต้อนรับสู่เซิร์ฟเวอร์

━━━━━━━━━━━━━━━━━━

📌 กดปุ่มด้านล่างเพื่อยืนยันตัวตน

✅ ปลดล็อกห้องทั้งหมด
✅ รับยศอัตโนมัติ
✅ เข้าใช้งานเซิร์ฟเวอร์ได้ทันที

━━━━━━━━━━━━━━━━━━

@everyone
`)

    .setThumbnail(
        client.user.displayAvatarURL()
    )

    .setFooter({
        text:
        "ATLAS FAM • VERIFY SYSTEM"
    })

    .setTimestamp();

    // ================= BUTTON =================

    const row =
    new ActionRowBuilder()

    .addComponents(

        new ButtonBuilder()

        .setCustomId(
            "verify_btn"
        )

        .setLabel("VERIFY")

        .setEmoji("✅")

        .setStyle(
            ButtonStyle.Success
        )

    );

    // ================= SEND VERIFY =================

    for (const data of SERVERS) {

        try {

            const channel =
            await client.channels.fetch(
                data.verifyChannelId
            );

            // ================= DELETE OLD =================

            const messages =
            await channel.messages.fetch({
                limit: 100
            });

            const botMessages =
            messages.filter(
                msg =>
                msg.author.id ===
                client.user.id
            );

            for (
                const msg
                of botMessages.values()
            ) {

                await msg.delete()
                .catch(() => {});

            }

            // ================= SEND NEW =================

            await channel.send({

                embeds: [embed],

                components: [row]

            });

            console.log(
`[VERIFY] SENT IN ${channel.name}`
            );

        } catch {

            console.log(
`[ERROR] ${data.verifyChannelId}`
            );

        }

    }

});

// ================= VERIFY =================

client.on(
    Events.InteractionCreate,

async interaction => {

    if (
        !interaction.isButton()
    ) return;

    if (
        interaction.customId !==
        "verify_btn"
    ) return;

    await interaction.deferReply({
        ephemeral: true
    });

    const data =
    SERVERS.find(

        s =>
        s.serverId ===
        interaction.guild.id

    );

    if (!data) {

        return interaction.editReply({

            content:
            "❌ ไม่มี config"

        });

    }

    const role =
    interaction.guild.roles.cache.get(
        data.roleId
    );

    if (
        interaction.member.roles.cache.has(
            data.roleId
        )
    ) {

        return interaction.editReply({

            content:
            "❌ คุณ Verify แล้ว"

        });

    }

    try {

        await interaction.member.roles.add(
            role
        );

    } catch {

        return interaction.editReply({

            content:
            "❌ บอทไม่มีสิทธิ์"

        });

    }

    // ================= VERIFIED COUNT =================

    VERIFIED_COUNT.count++;

    // ================= NICKNAME =================

    await interaction.member.setNickname(

        `✓ ${interaction.user.username}`

    ).catch(() => {});

    // ================= SUCCESS =================

    const done =
    new EmbedBuilder()

    .setColor("#57F287")

    .setTitle(
        "✅ VERIFY SUCCESS"
    )

    .setDescription(`
ยืนยันตัวตนสำเร็จ

🎉 ยินดีต้อนรับ
`)

    .setThumbnail(
        interaction.user.displayAvatarURL()
    )

    .setTimestamp();

    await interaction.editReply({

        embeds: [done]

    });

    // ================= LOG =================

    const logChannel =
    interaction.guild.channels.cache.get(
        data.logChannelId
    );

    if (logChannel) {

        const log =
        new EmbedBuilder()

        .setColor("#5865F2")

        .setTitle(
            "🔐 MEMBER VERIFIED"
        )

        .setDescription(`
👤 User:
${interaction.user}

🆔 ID:
${interaction.user.id}
`)

        .setTimestamp();

        await logChannel.send({

            embeds: [log]

        }).catch(() => {});

    }

    console.log(
`[VERIFY] ${interaction.user.tag} IN ${interaction.guild.name}`
    );

});

// ================= DASHBOARD =================

app.get("/", (req, res) => {

    let serverList = "";

    SERVERS.forEach(server => {

        serverList += `

        <div
        style="
        background:#181818;
        padding:15px;
        margin-top:15px;
        border-radius:15px;
        ">

        <p>
        🌐 ${server.serverId}
        </p>

        <p>
        🔐 ${server.roleId}
        </p>

        <p>
        📢 ${server.verifyChannelId}
        </p>

        <p>
        📜 ${server.logChannelId}
        </p>

        </div>

        `;

    });

    res.send(`

    <html>

    <head>

    <title>
    ATLAS DASHBOARD
    </title>

    <style>

    body{
        background:#0f0f0f;
        color:white;
        font-family:Arial;
        padding:40px;
    }

    input{
        width:100%;
        padding:12px;
        margin-top:10px;
        border:none;
        border-radius:10px;
    }

    button{
        width:100%;
        padding:12px;
        margin-top:15px;
        border:none;
        border-radius:10px;
        background:#5865F2;
        color:white;
        font-size:18px;
    }

    .box{
        max-width:500px;
        margin:auto;
        background:#121212;
        padding:30px;
        border-radius:20px;
    }

    </style>

    </head>

    <body>

    <div class="box">

    <h1>
    🔐 ATLAS DASHBOARD
    </h1>

    <h2>
    👥 Verified:
    ${VERIFIED_COUNT.count}
    </h2>

    <h2>
    🌐 Servers:
    ${client.guilds.cache.size}
    </h2>

    <form method="POST" action="/add">

    <input
    name="serverId"
    placeholder="SERVER ID"
    required>

    <input
    name="roleId"
    placeholder="ROLE ID"
    required>

    <input
    name="verifyChannelId"
    placeholder="VERIFY CHANNEL ID"
    required>

    <input
    name="logChannelId"
    placeholder="LOG CHANNEL ID"
    required>

    <button type="submit">

    ADD SERVER

    </button>

    </form>

    ${serverList}

    </div>

    </body>

    </html>

    `);

});

// ================= ADD SERVER =================

app.post("/add", (req, res) => {

    const newServer = {

        serverId:
        req.body.serverId,

        roleId:
        req.body.roleId,

        verifyChannelId:
        req.body.verifyChannelId,

        logChannelId:
        req.body.logChannelId

    };

    SERVERS.push(newServer);

    fs.writeFileSync(

        "./servers.json",

        JSON.stringify(
            SERVERS,
            null,
            4
        )

    );

    res.send(`

    <html>

    <body
    style="
    background:#0f0f0f;
    color:white;
    font-family:Arial;
    text-align:center;
    padding-top:100px;
    ">

    <h1>
    ✅ ADDED SUCCESS
    </h1>

    <a
    href="/"
    style="
    color:#5865F2;
    font-size:20px;
    ">

    BACK

    </a>

    </body>

    </html>

    `);

});

// ================= WEB =================

app.listen(3000, () => {

    console.log(
        "[DASHBOARD] ONLINE"
    );

});

// ================= LOGIN =================

client.login(TOKEN);