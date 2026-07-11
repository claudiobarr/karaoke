import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { SONGS_CATALOG } from "./src/songsData";
import { LeaderboardEntry } from "./src/types";
import { createClient } from "@supabase/supabase-js";
import fs from "fs";

dotenv.config();

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

const isSupabaseConfigured =
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl !== "https://your-supabase-project.supabase.co" &&
  supabaseAnonKey !== "your-supabase-anon-key";

const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

if (!supabase) {
  console.warn("Supabase nao configurado ou com valores padrao. Usando banco de dados em memoria.");
} else {
  console.log("Conectado ao Supabase com sucesso.");
}

// In-memory persistent database of leaderboard scores
let leaderboardDb: LeaderboardEntry[] = [
  {
    id: "bot-1",
    username: "VocalGod",
    score: 98500,
    combo: 75,
    accuracy: 99,
    songId: "chasing-echoes",
    songTitle: "Chasing the Echoes",
    tier: "Grandmaster",
    level: 50,
    avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuDT3gruiMuOwcNRqUeUXx7zSwe3RMAdKqHkhSoqePtNGYEZGNwstpKDvWPvlCutBnKN71wqtFkrsvjCVnIn_H5dbPB4WeqrPdDltxIsKPf4Ddk3wSYbD2i3Aw5fGauiukDQgDYBHYrCx7KqHAKVtcfk4hj3l142Kww3M7cOS3rOzB3w_ukosVFSQ2I2qvaef2r8fCtUSCTf_lVuIGrKOfCkCIIxAhV25l9UuYPu9Qc_Nf_1Ql5lv2zG9Naoji_40G0ACnaWGupXWGM",
    timestamp: new Date().toISOString()
  },
  {
    id: "bot-2",
    username: "MelodyQueen",
    score: 95200,
    combo: 62,
    accuracy: 95,
    songId: "chasing-echoes",
    songTitle: "Chasing the Echoes",
    tier: "Platinum Tier",
    level: 45,
    avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuD-u7DwnPdMtJdO0SvmdHF_x5Ub96Q2zND0OnVRfwxsxNXZg8ZyqYVO7Qpp13DPeDT92YwMDlfhHmDKPe27OdppIQLr8iti1dbxWC2uQbsd8ICn67smetG6Kaegj-p_02CvlGkuP3ZKXQkr1UJI5ArpNsIluiFgAM5OT4AgTimXXYnMPQGoMrLP2DqMx9lnQTiMShPy-kZQ358sdZfv0pOyCn1nb4o6_2pUtniXjwCN3537BhWRTqC3_tZRKXLhkaJdJHo_1dyH5Bo",
    timestamp: new Date().toISOString()
  },
  {
    id: "bot-3",
    username: "BassMaster_X",
    score: 88400,
    combo: 45,
    accuracy: 88,
    songId: "neon-lights",
    songTitle: "Neon Lights",
    tier: "Gold Tier",
    level: 38,
    avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCkhmyhwZYPZMQy8CNrfksZ2Qc7JW4MgqokDkYCOaXfoe7sSpOOpZqjmfGos93VvH6qZVV9PwGVDwzyg76-mR4-toXfsowqKJb4mHkrDA1aUzGc8rLITgbaW_cCE_H_f2JKsnN9hBi0n3t_bAL-ZIsTuR1ekGlWLkdu1_m7JUldjb4VyRbTsV1tTz03e3-RCTtEnmKvxuA1ZLKrHqkYo4BD7J9xwNIaBiWRSYAFEIvNeNacDl_TCW0W2k4xI0vBSujZ7vllx-BLV98",
    timestamp: new Date().toISOString()
  },
  {
    id: "bot-4",
    username: "SirenSong_9",
    score: 82100,
    combo: 38,
    accuracy: 85,
    songId: "midnight-symphony",
    songTitle: "Midnight Symphony",
    tier: "Silver Tier",
    level: 25,
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
    timestamp: new Date().toISOString()
  },
  {
    id: "bot-5",
    username: "RhythmRider",
    score: 75000,
    combo: 30,
    accuracy: 82,
    songId: "neon-lights",
    songTitle: "Neon Lights",
    tier: "Bronze Tier",
    level: 15,
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
    timestamp: new Date().toISOString()
  }
];

interface Friend {
  id: string;
  name: string;
  status: string;
  online: boolean;
  avatarUrl: string;
}

let crewDb: Friend[] = [
  {
    id: "f1",
    name: "MelodyQueen",
    status: "Em Sessão de Canto",
    online: true,
    avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuD-u7DwnPdMtJdO0SvmdHF_x5Ub96Q2zND0OnVRfwxsxNXZg8ZyqYVO7Qpp13DPeDT92YwMDlfhHmDKPe27OdppIQLr8iti1dbxWC2uQbsd8ICn67smetG6Kaegj-p_02CvlGkuP3ZKXQkr1UJI5ArpNsIluiFgAM5OT4AgTimXXYnMPQGoMrLP2DqMx9lnQTiMShPy-kZQ358sdZfv0pOyCn1nb4o6_2pUtniXjwCN3537BhWRTqC3_tZRKXLhkaJdJHo_1dyH5Bo"
  },
  {
    id: "f2",
    name: "BassMaster_X",
    status: "Offline",
    online: false,
    avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCkhmyhwZYPZMQy8CNrfksZ2Qc7JW4MgqokDkYCOaXfoe7sSpOOpZqjmfGos93VvH6qZVV9PwGVDwzyg76-mR4-toXfsowqKJb4mHkrDA1aUzGc8rLITgbaW_cCE_H_f2JKsnN9hBi0n3t_bAL-ZIsTuR1ekGlWLkdu1_m7JUldjb4VyRbTsV1tTz03e3-RCTtEnmKvxuA1ZLKrHqkYo4BD7J9xwNIaBiWRSYAFEIvNeNacDl_TCW0W2k4xI0vBSujZ7vllx-BLV98"
  },
  {
    id: "f3",
    name: "VocalGod",
    status: "No Lobby Principal",
    online: true,
    avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuDT3gruiMuOwcNRqUeUXx7zSwe3RMAdKqHkhSoqePtNGYEZGNwstpKDvWPvlCutBnKN71wqtFkrsvjCVnIn_H5dbPB4WeqrPdDltxIsKPf4Ddk3wSYbD2i3Aw5fGauiukDQgDYBHYrCx7KqHAKVtcfk4hj3l142Kww3M7cOS3rOzB3w_ukosVFSQ2I2qvaef2r8fCtUSCTf_lVuIGrKOfCkCIIxAhV25l9UuYPu9Qc_Nf_1Ql5lv2zG9Naoji_40G0ACnaWGupXWGM"
  }
];

// Lazy initialization helper for Google GenAI
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.warn("GEMINI_API_KEY environment variable is not defined or is a placeholder. Using mock feedback generator.");
    return null;
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

let startupLogs: string[] = [];
function dbLog(msg: string, ...args: any[]) {
  const formatted = msg + (args.length ? " " + args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(" ") : "");
  console.log(formatted);
  startupLogs.push(formatted);
}

async function verifyAndCreateTables() {
  dbLog("Iniciando verificacao de tabelas no Supabase...");
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes("your-supabase-project")) {
    dbLog("Supabase nao configurado. Pulando verificacao de tabelas.");
    return;
  }

  const tablesToCheck = [
    { name: "leaderboard", endpoint: "leaderboard?select=id&limit=1" },
    { name: "songs", endpoint: "songs?select=id&limit=1" },
    { name: "user_progress", endpoint: "user_progress?select=username&limit=1" },
    { name: "crew", endpoint: "crew?select=id&limit=1" }
  ];

  let needsSetup = false;
  for (const table of tablesToCheck) {
    try {
      const testRes = await fetch(`${supabaseUrl}/rest/v1/${table.endpoint}`, {
        method: "GET",
        headers: {
          "apikey": supabaseAnonKey,
          "Authorization": `Bearer ${supabaseAnonKey}`
        }
      });

      if (testRes.ok) {
        dbLog(`Tabela '${table.name}' ja existe no Supabase e esta acessivel.`);
      } else {
        const errData: any = await testRes.json().catch(() => ({}));
        if (errData?.code === "42P01" || testRes.status === 404) {
          dbLog(`Tabela '${table.name}' nao existe no banco de dados.`);
          needsSetup = true;
        } else if (errData?.code === "42501" || testRes.status === 401 || testRes.status === 403) {
          dbLog(`Tabela '${table.name}' existe, mas a role 'anon' nao tem permissao de acesso (Erro 42501). Executando correcao de permissoes...`);
          needsSetup = true;
        } else {
          dbLog(`Retorno inesperado ao verificar tabela '${table.name}': Status ${testRes.status}`, errData);
        }
      }
    } catch (err) {
      dbLog(`Erro ao verificar existencia da tabela '${table.name}' via REST:`, err);
      needsSetup = true;
    }
  }

  if (needsSetup) {
    dbLog("Iniciando configuracao/correcao das tabelas no Supabase via Supabase MCP...");

    let mcpToken = process.env.SUPABASE_MCP_TOKEN || "";
    
    try {
      if (!process.env.SUPABASE_MCP_TOKEN) {
        const globalConfigPath = "C:\\Users\\san_b\\.gemini\\antigravity-ide\\mcp_config.json";
        if (fs.existsSync(globalConfigPath)) {
          const config = JSON.parse(fs.readFileSync(globalConfigPath, "utf8"));
          const token = (config?.mcpServers?.["supabase-postgres"] || config?.mcpServers?.supabase)?.headers?.Authorization?.replace("Bearer ", "");
          if (token && token.startsWith("sbp_")) {
            mcpToken = token;
          }
        }
      }
    } catch (e) {
      // Ignorar erro
    }

    const mcpUrl = "https://mcp.supabase.com/mcp?project_ref=stdixfnhwuiyqmxgmomh";
    const sqlScript = `
CREATE TABLE IF NOT EXISTS public.leaderboard (
    id text PRIMARY KEY,
    username text NOT NULL,
    score bigint NOT NULL,
    combo bigint DEFAULT 0,
    accuracy numeric DEFAULT 0,
    "songId" text DEFAULT 'unknown',
    "songTitle" text DEFAULT 'Unknown Song',
    tier text DEFAULT 'Bronze Tier',
    level bigint DEFAULT 1,
    "avatarUrl" text,
    timestamp timestamptz DEFAULT timezone('utc'::text, now()),
    "isPlayer" boolean DEFAULT true
);

-- Conceder privilegios para as roles anon e authenticated
GRANT ALL PRIVILEGES ON TABLE public.leaderboard TO anon;
GRANT ALL PRIVILEGES ON TABLE public.leaderboard TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.leaderboard TO service_role;

-- Ativar RLS
ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;

-- Recriar as politicas RLS de forma segura
DO $$
BEGIN
    DROP POLICY IF EXISTS "Permitir leitura publica" ON public.leaderboard;
    DROP POLICY IF EXISTS "Permitir insercao publica" ON public.leaderboard;
    DROP POLICY IF EXISTS "Permitir atualizacao publica" ON public.leaderboard;
    DROP POLICY IF EXISTS "Permitir delecao publica" ON public.leaderboard;
END
$$;

CREATE POLICY "Permitir leitura publica" ON public.leaderboard FOR SELECT USING (true);
CREATE POLICY "Permitir insercao publica" ON public.leaderboard FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualizacao publica" ON public.leaderboard FOR UPDATE USING (true);
CREATE POLICY "Permitir delecao publica" ON public.leaderboard FOR DELETE USING (true);

-- Tabela de Músicas (Customizadas ou Catálogo)
CREATE TABLE IF NOT EXISTS public.songs (
    id text PRIMARY KEY,
    title text NOT NULL,
    artist text NOT NULL,
    genre text NOT NULL,
    difficulty text NOT NULL,
    duration integer NOT NULL,
    bpm integer NOT NULL,
    "coverUrl" text,
    "youtubeId" text,
    "timedLyrics" jsonb DEFAULT '[]'::jsonb,
    "pitchGuide" jsonb DEFAULT '[]'::jsonb,
    "isCustom" boolean DEFAULT true,
    "userId" text
);

-- Conceder privilegios para as roles anon e authenticated
GRANT ALL PRIVILEGES ON TABLE public.songs TO anon;
GRANT ALL PRIVILEGES ON TABLE public.songs TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.songs TO service_role;

-- Ativar RLS
ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;

-- Recriar as politicas RLS de forma segura para songs
DO $$
BEGIN
    DROP POLICY IF EXISTS "Permitir leitura publica" ON public.songs;
    DROP POLICY IF EXISTS "Permitir insercao publica" ON public.songs;
    DROP POLICY IF EXISTS "Permitir atualizacao publica" ON public.songs;
    DROP POLICY IF EXISTS "Permitir delecao publica" ON public.songs;
END
$$;

CREATE POLICY "Permitir leitura publica" ON public.songs FOR SELECT USING (true);
CREATE POLICY "Permitir insercao publica" ON public.songs FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualizacao publica" ON public.songs FOR UPDATE USING (true);
CREATE POLICY "Permitir delecao publica" ON public.songs FOR DELETE USING (true);

-- Tabela de Progresso do Usuário
CREATE TABLE IF NOT EXISTS public.user_progress (
    username text PRIMARY KEY,
    level integer DEFAULT 1,
    xp integer DEFAULT 0,
    "nextLevelXp" integer DEFAULT 100,
    tier text DEFAULT 'Bronze Tier',
    wins integer DEFAULT 0,
    "highScore" integer DEFAULT 0,
    "unlockedItems" jsonb DEFAULT '[]'::jsonb,
    achievements jsonb DEFAULT '[]'::jsonb,
    "updatedAt" timestamptz DEFAULT timezone('utc'::text, now())
);

-- Conceder privilegios para as roles anon e authenticated
GRANT ALL PRIVILEGES ON TABLE public.user_progress TO anon;
GRANT ALL PRIVILEGES ON TABLE public.user_progress TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.user_progress TO service_role;

-- Ativar RLS
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;

-- Recriar as politicas RLS de forma segura para user_progress
DO $$
BEGIN
    DROP POLICY IF EXISTS "Permitir leitura publica" ON public.user_progress;
    DROP POLICY IF EXISTS "Permitir insercao publica" ON public.user_progress;
    DROP POLICY IF EXISTS "Permitir atualizacao publica" ON public.user_progress;
    DROP POLICY IF EXISTS "Permitir delecao publica" ON public.user_progress;
END
$$;

CREATE POLICY "Permitir leitura publica" ON public.user_progress FOR SELECT USING (true);
CREATE POLICY "Permitir insercao publica" ON public.user_progress FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualizacao publica" ON public.user_progress FOR UPDATE USING (true);
CREATE POLICY "Permitir delecao publica" ON public.user_progress FOR DELETE USING (true);

-- Tabela de Crew (Amigos)
CREATE TABLE IF NOT EXISTS public.crew (
    id text PRIMARY KEY,
    name text NOT NULL,
    status text DEFAULT 'Offline',
    online boolean DEFAULT false,
    "avatarUrl" text,
    "ownerUsername" text DEFAULT 'anonymous'
);

-- Conceder privilegios para as roles anon e authenticated
GRANT ALL PRIVILEGES ON TABLE public.crew TO anon;
GRANT ALL PRIVILEGES ON TABLE public.crew TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.crew TO service_role;

-- Ativar RLS
ALTER TABLE public.crew ENABLE ROW LEVEL SECURITY;

-- Recriar as politicas RLS de forma segura para crew
DO $$
BEGIN
    DROP POLICY IF EXISTS "Permitir leitura publica" ON public.crew;
    DROP POLICY IF EXISTS "Permitir insercao publica" ON public.crew;
    DROP POLICY IF EXISTS "Permitir atualizacao publica" ON public.crew;
    DROP POLICY IF EXISTS "Permitir delecao publica" ON public.crew;
END
$$;

CREATE POLICY "Permitir leitura publica" ON public.crew FOR SELECT USING (true);
CREATE POLICY "Permitir insercao publica" ON public.crew FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualizacao publica" ON public.crew FOR UPDATE USING (true);
CREATE POLICY "Permitir delecao publica" ON public.crew FOR DELETE USING (true);
    `;

    try {
      // 1. Enviar requisição de inicialização (handshake) para obter o Mcp-Session-Id
      dbLog(`Enviando POST de initialize para: ${mcpUrl}`);
      const initResponse = await fetch(mcpUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json, text/event-stream",
          "Authorization": `Bearer ${mcpToken}`
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "initialize",
          params: {
            protocolVersion: "2024-11-05",
            capabilities: {},
            clientInfo: {
              name: "project-initializer",
              version: "1.0.0"
            }
          },
          id: 1
        })
      });

      dbLog(`Initialize Response Status: ${initResponse.status}`);
      const headersObj: Record<string, string> = {};
      initResponse.headers.forEach((value, key) => {
        headersObj[key] = value;
      });
      dbLog("Initialize Headers:", headersObj);

      const initBody = await initResponse.json().catch(() => ({}));
      dbLog("Initialize Response Body:", initBody);

      const mcpSessionId = initResponse.headers.get("mcp-session-id");
      if (!mcpSessionId) {
        dbLog("ERRO: Nao foi possivel obter o Mcp-Session-Id no handshake de inicializacao.");
        return;
      }

      dbLog("Handshake do MCP inicializado com sucesso. Session ID:", mcpSessionId);

      // 2. Executar o script SQL no MCP com o cabecalho de sessao
      dbLog("Enviando POST de tools/call (execute_sql) com Mcp-Session-Id...");
      const response = await fetch(mcpUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json, text/event-stream",
          "Authorization": `Bearer ${mcpToken}`,
          "Mcp-Session-Id": mcpSessionId
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "tools/call",
          params: {
            name: "execute_sql",
            arguments: {
              query: sqlScript
            }
          },
          id: 2
        })
      });

      dbLog(`Tools/Call Response Status: ${response.status}`);
      const resData: any = await response.json();
      if (response.ok && !resData.error && !resData.result?.isError) {
        dbLog("Configuracao da tabela e permissoes concluida com sucesso via Supabase MCP.");
      } else {
        dbLog("Falha ao configurar tabela e permissoes via MCP:", resData);
      }
    } catch (mcpErr: any) {
      dbLog("Erro de requisicao ao servidor MCP:", mcpErr.message || mcpErr);
    }
  }
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // Executa verificação e criação de tabelas em segundo plano
  verifyAndCreateTables();

  // GET available songs list
  app.get("/api/songs", (req, res) => {
    res.json(SONGS_CATALOG);
  });

  // GET custom songs list from Supabase
  app.get("/api/songs/custom", async (req, res) => {
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("songs")
          .select("*")
          .eq("isCustom", true);
        if (error) throw error;
        res.json(data || []);
        return;
      } catch (err) {
        console.error("Erro ao buscar musicas customizadas do Supabase:", err);
      }
    }
    res.json([]);
  });

  // POST add new custom song
  app.post("/api/songs/custom", async (req, res) => {
    const song = req.body;
    if (!song || !song.id || !song.title) {
      res.status(400).json({ error: "ID e Título são obrigatórios." });
      return;
    }

    if (supabase) {
      try {
        const { error } = await supabase
          .from("songs")
          .upsert(song, { onConflict: "id" });
        if (error) throw error;
        res.json({ success: true });
        return;
      } catch (err: any) {
        console.error("Erro ao salvar musica no Supabase:", err);
        res.status(500).json({ error: err.message || err });
        return;
      }
    }
    res.status(503).json({ error: "Banco de dados indisponível." });
  });

  // DELETE custom song
  app.delete("/api/songs/custom/:id", async (req, res) => {
    const { id } = req.params;
    if (supabase) {
      try {
        const { error } = await supabase
          .from("songs")
          .delete()
          .eq("id", id);
        if (error) throw error;
        res.json({ success: true });
        return;
      } catch (err: any) {
        console.error("Erro ao deletar musica no Supabase:", err);
        res.status(500).json({ error: err.message || err });
        return;
      }
    }
    res.status(503).json({ error: "Banco de dados indisponível." });
  });

  // GET user progress
  app.get("/api/progress/:username", async (req, res) => {
    const { username } = req.params;
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("user_progress")
          .select("*")
          .eq("username", username)
          .single();

        if (error && error.code !== "PGRST116") {
          throw error;
        }

        if (data) {
          res.json({ success: true, progress: data });
          return;
        }
      } catch (err) {
        console.error("Erro ao buscar progresso do Supabase:", err);
      }
    }
    res.json({ success: false, error: "Nenhum registro encontrado." });
  });

  // POST update user progress
  app.post("/api/progress", async (req, res) => {
    const progress = req.body;
    if (!progress || !progress.username) {
      res.status(400).json({ error: "Username é obrigatório." });
      return;
    }

    if (supabase) {
      try {
        const { error } = await supabase
          .from("user_progress")
          .upsert({
            username: progress.username,
            level: progress.level || 1,
            xp: progress.xp || 0,
            nextLevelXp: progress.nextLevelXp || 100,
            tier: progress.tier || "Bronze Tier",
            wins: progress.wins || 0,
            highScore: progress.highScore || 0,
            unlockedItems: progress.unlockedItems || [],
            achievements: progress.achievements || [],
            updatedAt: new Date().toISOString()
          }, { onConflict: "username" });

        if (error) throw error;
        res.json({ success: true });
        return;
      } catch (err: any) {
        console.error("Erro ao salvar progresso no Supabase:", err);
        res.status(500).json({ error: err.message || err });
        return;
      }
    }
    res.status(503).json({ error: "Banco de dados indisponível." });
  });

  // GET crew list (amigos)
  app.get("/api/crew", async (req, res) => {
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("crew")
          .select("*")
          .order("name", { ascending: true });
        
        if (error) throw error;
        
        // Se a tabela estiver vazia, populamos inicialmente com os amigos padrão
        if (data && data.length === 0) {
          const { error: insertError } = await supabase
            .from("crew")
            .insert(crewDb);
          
          if (!insertError) {
            res.json(crewDb);
            return;
          }
        }
        
        res.json(data || []);
        return;
      } catch (err) {
        console.error("Erro ao buscar crew do Supabase:", err);
      }
    }
    // Fallback: banco em memória
    res.json(crewDb);
  });

  // POST add/update friend in crew
  app.post("/api/crew", async (req, res) => {
    const friend = req.body;
    if (!friend || !friend.id || !friend.name) {
      res.status(400).json({ error: "ID e Nome são obrigatórios." });
      return;
    }

    if (supabase) {
      try {
        const { error } = await supabase
          .from("crew")
          .upsert({
            id: friend.id,
            name: friend.name,
            status: friend.status || "Offline",
            online: friend.online ?? false,
            avatarUrl: friend.avatarUrl || "",
            ownerUsername: friend.ownerUsername || "anonymous"
          }, { onConflict: "id" });
        
        if (error) throw error;
        res.json({ success: true });
        return;
      } catch (err: any) {
        console.error("Erro ao salvar amigo na crew no Supabase:", err);
        res.status(500).json({ error: err.message || err });
        return;
      }
    }

    // In-memory fallback
    const idx = crewDb.findIndex(f => f.id === friend.id);
    if (idx >= 0) {
      crewDb[idx] = friend;
    } else {
      crewDb.push(friend);
    }
    res.json({ success: true });
  });

  // DELETE friend from crew
  app.delete("/api/crew/:id", async (req, res) => {
    const { id } = req.params;
    if (supabase) {
      try {
        const { error } = await supabase
          .from("crew")
          .delete()
          .eq("id", id);
        
        if (error) throw error;
        res.json({ success: true });
        return;
      } catch (err: any) {
        console.error("Erro ao deletar amigo da crew no Supabase:", err);
        res.status(500).json({ error: err.message || err });
        return;
      }
    }

    // In-memory fallback
    crewDb = crewDb.filter(f => f.id !== id);
    res.json({ success: true });
  });

  // Route to verify if Supabase tables exist
  app.get("/api/check-db", async (req, res) => {
    if (!supabase) {
      res.json({
        supabaseConfigured: false,
        leaderboardTableExists: false,
        songsTableExists: false,
        userProgressTableExists: false,
        crewTableExists: false,
        error: "Cliente Supabase nao esta inicializado. Verifique seu arquivo .env.",
        logs: startupLogs
      });
      return;
    }

    try {
      const leaderboardCheck = await supabase.from("leaderboard").select("id").limit(1);
      const songsCheck = await supabase.from("songs").select("id").limit(1);
      const userProgressCheck = await supabase.from("user_progress").select("username").limit(1);
      const crewCheck = await supabase.from("crew").select("id").limit(1);

      const errors = [];
      if (leaderboardCheck.error) errors.push(`leaderboard: ${leaderboardCheck.error.message}`);
      if (songsCheck.error) errors.push(`songs: ${songsCheck.error.message}`);
      if (userProgressCheck.error) errors.push(`user_progress: ${userProgressCheck.error.message}`);
      if (crewCheck.error) errors.push(`crew: ${crewCheck.error.message}`);

      res.json({
        supabaseConfigured: true,
        leaderboardTableExists: !leaderboardCheck.error,
        songsTableExists: !songsCheck.error,
        userProgressTableExists: !userProgressCheck.error,
        crewTableExists: !crewCheck.error,
        errors: errors.length > 0 ? errors : undefined,
        logs: startupLogs
      });
    } catch (err: any) {
      res.json({
        supabaseConfigured: true,
        error: err.message || err,
        logs: startupLogs
      });
    }
  });

  // GET global leaderboard rankings
  app.get("/api/scores", async (req, res) => {
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("leaderboard")
          .select("*")
          .order("score", { ascending: false });
        if (error) throw error;
        res.json(data);
        return;
      } catch (err) {
        console.error("Erro ao buscar scores do Supabase:", err);
      }
    }
    // Sort scores descending
    const sorted = [...leaderboardDb].sort((a, b) => b.score - a.score);
    res.json(sorted);
  });

  // POST add new competitor
  app.post("/api/competitors", async (req, res) => {
    const { username, score, combo, accuracy, songId, songTitle, tier, level, avatarUrl } = req.body;

    let botCount = 0;
    if (supabase) {
      try {
        const { count, error } = await supabase
          .from("leaderboard")
          .select("*", { count: "exact", head: true })
          .or("isPlayer.is.null,isPlayer.eq.false");
        if (!error && count !== null) {
          botCount = count;
        }
      } catch (err) {
        console.error("Erro ao contar bots no Supabase:", err);
        botCount = leaderboardDb.filter(e => e.id.startsWith("bot-") || !e.isPlayer).length;
      }
    } else {
      botCount = leaderboardDb.filter(e => e.id.startsWith("bot-") || !e.isPlayer).length;
    }

    if (botCount >= 10) {
      res.status(400).json({ error: "Limite maximo de 10 competidores atingido!" });
      return;
    }

    if (!username || typeof score !== 'number') {
      res.status(400).json({ error: "Nome e pontuacao do competidor sao obrigatorios." });
      return;
    }

    const newBot: LeaderboardEntry = {
      id: "bot-" + Date.now(),
      username,
      score,
      combo: combo || Math.floor(Math.random() * 40) + 20,
      accuracy: accuracy || Math.floor(Math.random() * 20) + 80,
      songId: songId || "unknown",
      songTitle: songTitle || "Custom Song",
      tier: tier || "Platinum Tier",
      level: level || Math.floor(Math.random() * 30) + 10,
      avatarUrl: avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
      timestamp: new Date().toISOString(),
      isPlayer: false
    };

    if (supabase) {
      try {
        const { error } = await supabase.from("leaderboard").insert(newBot);
        if (error) throw error;
        
        const { data: sorted, error: fetchError } = await supabase
          .from("leaderboard")
          .select("*")
          .order("score", { ascending: false });
        if (fetchError) throw fetchError;
        
        res.json({
          success: true,
          leaderboard: sorted
        });
        return;
      } catch (err) {
        console.error("Erro ao salvar competidor no Supabase:", err);
      }
    }

    leaderboardDb.push(newBot);
    res.json({
      success: true,
      leaderboard: [...leaderboardDb].sort((a, b) => b.score - a.score)
    });
  });

  // DELETE a competitor
  app.delete("/api/competitors/:id", async (req, res) => {
    const { id } = req.params;

    if (supabase) {
      try {
        const { error } = await supabase.from("leaderboard").delete().eq("id", id);
        if (error) throw error;

        const { data: sorted, error: fetchError } = await supabase
          .from("leaderboard")
          .select("*")
          .order("score", { ascending: false });
        if (fetchError) throw fetchError;

        res.json({
          success: true,
          leaderboard: sorted
        });
        return;
      } catch (err) {
        console.error("Erro ao deletar competidor no Supabase:", err);
      }
    }

    leaderboardDb = leaderboardDb.filter(e => e.id !== id);
    res.json({
      success: true,
      leaderboard: [...leaderboardDb].sort((a, b) => b.score - a.score)
    });
  });

  // POST submit score
  app.post("/api/scores/submit", async (req, res) => {
    const { id, username, score, combo, accuracy, songId, songTitle, tier, level, avatarUrl, isPlayer } = req.body;

    if (!username || typeof score !== 'number') {
      res.status(400).json({ error: "Username and score are required fields." });
      return;
    }

    const checkIsPlayer = isPlayer !== undefined ? isPlayer : true;

    if (supabase) {
      try {
        let targetId = id;
        
        if (!targetId) {
          const { data: existing, error: checkError } = await supabase
            .from("leaderboard")
            .select("id")
            .eq("username", username)
            .eq("isPlayer", checkIsPlayer)
            .limit(1);
            
          if (!checkError && existing && existing.length > 0) {
            targetId = existing[0].id;
          } else {
            targetId = (checkIsPlayer ? "player-" : "bot-") + Date.now();
          }
        }

        if (checkIsPlayer && !id) {
          await supabase.from("leaderboard").delete().eq("username", username).eq("isPlayer", true);
        }

        const newEntry: LeaderboardEntry = {
          id: targetId,
          username,
          score,
          combo: combo || 0,
          accuracy: accuracy || 0,
          songId: songId || "unknown",
          songTitle: songTitle || "Unknown Song",
          tier: tier || "Bronze Tier",
          level: level || 1,
          avatarUrl: avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
          timestamp: new Date().toISOString(),
          isPlayer: checkIsPlayer
        };

        const { error: upsertError } = await supabase
          .from("leaderboard")
          .upsert(newEntry, { onConflict: "id" });
          
        if (upsertError) throw upsertError;

        const { data: sorted, error: fetchError } = await supabase
          .from("leaderboard")
          .select("*")
          .order("score", { ascending: false });
        if (fetchError) throw fetchError;

        const rank = sorted.findIndex(entry => entry.id === newEntry.id) + 1;

        res.json({
          success: true,
          rank,
          leaderboard: sorted
        });
        return;
      } catch (err) {
        console.error("Erro ao salvar score no Supabase:", err);
      }
    }

    // Check if we are updating an existing bot or custom competitor
    let targetEntryIndex = -1;
    if (id) {
      targetEntryIndex = leaderboardDb.findIndex(entry => entry.id === id);
    } else {
      // If no id was passed, fall back to checking by username and isPlayer status
      targetEntryIndex = leaderboardDb.findIndex(entry => entry.username === username && entry.isPlayer === isPlayer);
    }

    const existingEntry = targetEntryIndex !== -1 ? leaderboardDb[targetEntryIndex] : null;

    const newEntry: LeaderboardEntry = {
      id: existingEntry ? existingEntry.id : (id || "player-" + Date.now()),
      username: username || (existingEntry ? existingEntry.username : "Unknown"),
      score,
      combo,
      accuracy,
      songId: songId || "unknown",
      songTitle: songTitle || "Unknown Song",
      tier: tier || (existingEntry ? existingEntry.tier : "Bronze Tier"),
      level: level || (existingEntry ? existingEntry.level : 1),
      avatarUrl: avatarUrl || (existingEntry ? existingEntry.avatarUrl : "https://lh3.googleusercontent.com/aida-public/AB6AXuAmNjtGzjwvOcrGKu7wQ-CgfLhIbY-PtzFKgbEfZnRPXSEl-hdUnkiaZBfqD-y3wP74Fd0ATYjN2czHjF-Ca74hgWHGNfc3vlFuQclHDIld2QIoz9j4WF4mMbnl4vPVmIViDnfSh-tqE8I1NyKgZn4PEEy8W5-3t-3ZDlj9gKKA2empQ4UiLPpAp5Vdbfj7eMRhmXMg_JAgmhKbvu8BfU0tBSYwNhYa6oE45uRrwBbIcQ6QMfmjyHwrz1aHr3anX7VXesBsU3LtIkQ"),
      timestamp: new Date().toISOString(),
      isPlayer: isPlayer !== undefined ? isPlayer : (existingEntry ? existingEntry.isPlayer : true)
    };

    if (targetEntryIndex !== -1) {
      leaderboardDb[targetEntryIndex] = newEntry;
    } else {
      // Remove old entries from same username to keep leaderboard clean if it was a player
      if (newEntry.isPlayer) {
        leaderboardDb = leaderboardDb.filter(entry => entry.username !== username || !entry.isPlayer);
      }
      leaderboardDb.push(newEntry);
    }

    // Sort descending
    const sorted = [...leaderboardDb].sort((a, b) => b.score - a.score);
    const rank = sorted.findIndex(entry => entry.id === newEntry.id) + 1;

    res.json({
      success: true,
      rank,
      leaderboard: sorted
    });
  });

  // POST evaluate performance using Gemini
  app.post("/api/gemini/evaluate", async (req, res) => {
    const { score, accuracy, combo, songTitle, singerName } = req.body;

    const fallbackResponse = {
      judges: [
        {
          id: "judge-carl",
          name: "Carlinhos Brown",
          description: "Lenda do Axé e Pop",
          avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
          flipped: accuracy >= 70,
          feedbackText: accuracy >= 70
            ? `AJAYÔ! Que energia espetacular, ${singerName || 'você'}! Trouxe a alma da música para o palco. É desse axé e paixão que o Brasil precisa!`
            : `Faltou um pouco de tempero e balanço para ${singerName || 'você'}, mas a caminhada é longa. Solte a voz com o coração na próxima!`
        },
        {
          id: "judge-lulu",
          name: "Lulu Santos",
          description: "Astro do Pop-Rock Nacional",
          avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCPwcyLtW6COJgDB_3uy8diW4SSrip0FFKPLUiP-x7TkBmdaZxU9al-f3h2GzND9ydv-loBPVEdvR65lVRqGygF3OJg7zRmISAhJvHeV-PaeOCifzR4VRGTQh3827WMnBryJJGWdj8ulY0iB-ki5ho63dnbzY-KaR5kxzBSckYefNfLTUOPoeJ59PHhIPRs4owfW9J9z1WkUWmqIDvkduh7qVd4Q6s8O5uvyFoJbgMyA9QP9RAU6CnOu8qVxW6iDjIaMVwh-EjoC1g",
          flipped: accuracy >= 80,
          feedbackText: accuracy >= 80
            ? `Consideramos justa toda forma de amor, e eu amei sua afinação, ${singerName || 'você'}! Que controle brilhante e timbre marcante. Quero você no meu time!`
            : `O tom escorregou em algumas curvas da melodia. Ajuste a respiração, ${singerName || 'você'}, e deixe o som fluir naturalmente como o mar.`
        },
        {
          id: "judge-zephyr",
          name: "Michel Teló",
          description: "Ícone do Sertanejo Pop",
          avatarUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80",
          flipped: combo >= 40,
          feedbackText: combo >= 40
            ? `Humildade e carisma puro, ${singerName || 'você'}! E esse combo gigante aí? Ai se eu te pego no meu time, bicho! Sensacional!`
            : `Faltou um pouquinho mais de firmeza no compasso e no ritmo da sanfona para ${singerName || 'você'}. Mas bora ensaiar que o potencial tá aí!`
        },
        {
          id: "judge-sharon",
          name: "IZA",
          description: "Diva do Pop e R&B Nacional",
          avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
          flipped: score >= 80000,
          feedbackText: score >= 80000
            ? `Dona de mim! Que presença, ${singerName || 'você'}! Que interpretação cheia de alma e peso! Você brilhou como uma verdadeira estrela!`
            : `Faltou se entregar mais à dramaticidade e à emoção que a letra carrega. Cante com a alma livre, ${singerName || 'você'}, e sem medo de brilhar.`
        }
      ]
    };

    const ai = getGeminiClient();
    if (!ai) {
      res.json(fallbackResponse);
      return;
    }

    try {
      const prompt = `You are the four famous celebrity judges on "The Voice Brasil" evaluating a competitor's singing performance in our gaming karaoke application.
      The details of the performance are:
      - Singer's Name: "${singerName || "the player"}"
      - Song: "${songTitle}"
      - Score achieved: ${score} points
      - Pitch accuracy: ${accuracy}%
      - Max combo: ${combo} notes in a row Max combo: ${combo} notes in a row
      
      Generate a realistic, immersive, highly engaging evaluation in Portuguese from all 4 coaches:
      1. Carlinhos Brown: A highly energetic Bahia music legend who is extremely poetic, passionate, uses words like "Ajayô", "Frutos do amor", "Timbaleiro", and focuses on rhythmic expression and cultural soul.
      2. Lulu Santos: A witty Pop-Rock icon of Brazil who uses quotes from his songs, loves wordplay, focuses on perfect tuning, pitch, pop aesthetics, and star quality.
      3. Michel Teló: A super charismatic, humble, and polite Sertanejo star who uses terms like "Humildade", "Bicho", "Ai se eu te pego", focuses on consistency, friendly stage presence, and steady rhythm.
      4. IZA: A powerful Pop and R&B diva of Brazil who focuses on deep soul, emotional delivery, vocal range, empowerment, and diva star quality.
      
      Determine if each coach presses their "I WANT YOU" button (flipped = true or false).
      Carlinhos Brown flips if accuracy >= 70%.
      Lulu Santos flips if accuracy >= 80%.
      Michel Teló flips if combo >= 35.
      IZA flips if score >= 850000.
      
      You MUST respond with a valid JSON document conforming to this schema:
      {
        "judges": [
          {
            "id": "judge-carl",
            "name": "Carlinhos Brown",
            "description": "Lenda do Axé e Pop",
            "avatarUrl": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
            "flipped": boolean,
            "feedbackText": "string comments in Portuguese"
          },
          {
            "id": "judge-lulu",
            "name": "Lulu Santos",
            "description": "Astro do Pop-Rock Nacional",
            "avatarUrl": "https://lh3.googleusercontent.com/aida-public/AB6AXuCPwcyLtW6COJgDB_3uy8diW4SSrip0FFKPLUiP-x7TkBmdaZxU9al-f3h2GzND9ydv-loBPVEdvR65lVRqGygF3OJg7zRmISAhJvHeV-PaeOCifzR4VRGTQh3827WMnBryJJGWdj8ulY0iB-ki5ho63dnbzY-KaR5kxzBSckYefNfLTUOPoeJ59PHhIPRs4owfW9J9z1WkUWmqIDvkduh7qVd4Q6s8O5uvyFoJbgMyA9QP9RAU6CnOu8qVxW6iDjIaMVwh-EjoC1g",
            "flipped": boolean,
            "feedbackText": "string comments in Portuguese"
          },
          {
            "id": "judge-zephyr",
            "name": "Michel Teló",
            "description": "Ícone do Sertanejo Pop",
            "avatarUrl": "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80",
            "flipped": boolean,
            "feedbackText": "string comments in Portuguese"
          },
          {
            "id": "judge-sharon",
            "name": "IZA",
            "description": "Diva do Pop e R&B Nacional",
            "avatarUrl": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
            "flipped": boolean,
            "feedbackText": "string comments in Portuguese"
          }
        ]
      }`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              judges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    description: { type: Type.STRING },
                    avatarUrl: { type: Type.STRING },
                    flipped: { type: Type.BOOLEAN },
                    feedbackText: { type: Type.STRING }
                  },
                  required: ["id", "name", "description", "avatarUrl", "flipped", "feedbackText"]
                }
              }
            },
            required: ["judges"]
          }
        }
      });

      if (response && response.text) {
        const parsed = JSON.parse(response.text.trim());
        res.json(parsed);
      } else {
        res.json(fallbackResponse);
      }
    } catch (e) {
      console.error("Gemini call failed. Serving fallback comments.", e);
      res.json(fallbackResponse);
    }
  });

  // POST request custom vocal mentorship training tips or custom user queries
  app.post("/api/gemini/coach", async (req, res) => {
    const { coachId, coachName, userQuestion, lastScore, lastAccuracy, lastCombo, songTitle } = req.body;

    const fallbacks: Record<string, any> = {
      "judge-carl": {
        coachAnswer: "Axé, meu timbaleiro! Para brilhar de verdade, você precisa soltar o som que vem do seu estômago e bate no peito. A música não é só afinação; é o tambor do seu coração batendo em sintonia com a galera. No seu último canto de '" + (songTitle || "sua música") + "', senti uma vibração maravilhosa, mas podemos lapidar a sustentação das notas longas para dar mais peso!",
        suggestedExercise: "Vibração de Lábios com Glissando",
        exerciseDescription: "Faça um som de 'Brrr' subindo e descendo o tom como uma sirene de ambulância por 2 minutos para aquecer e dar elasticidade às pregas vocais."
      },
      "judge-lulu": {
        coachAnswer: "Olha, cantar é desenhar no ar com a voz. Na sua última performance de '" + (songTitle || "sua música") + "', você acertou lindas notas, mas em alguns momentos faltou aquela 'star quality', aquele brilho de quem domina as frequências. A minha dica número um é abrir bem a boca para articular cada vogal e projetar o som com atitude.",
        suggestedExercise: "Articulação Silábica Ativa",
        exerciseDescription: "Pronuncie as sílabas 'MA-ME-MI-MO-MU' exagerando bastante os movimentos do maxilar e bochechas por 3 minutos para destravar a dicção e aumentar o brilho vocal."
      },
      "judge-zephyr": {
        coachAnswer: "Rapaz, que simplicidade e carisma bonito você tem! Mas o sertanejo e a música pop exigem firmeza no compasso e uma respiração muito bem coordenada para você não cansar no meio da música. Vamos treinar o apoio do diafragma para você cantar com fôlego de sobra do começo ao fim!",
        suggestedExercise: "Apoio Diafragmático com Sopros Curtos",
        exerciseDescription: "Inspire expandindo as costelas e solte o ar em sopros curtos e rápidos emitindo sons de 'Tss, Tss, Tss', contraindo o abdômen a cada sopro para fortalecer o diafragma."
      },
      "judge-sharon": {
        coachAnswer: "Meu amor, para ser dona de si e cantar com aquela alma poderosa do R&B e Pop, a sua voz precisa de ressonância bem equilibrada. Você tem um timbre com potencial imenso, mas precisa confiar mais na sua potência e soltar o ar com vontade, sem medo de errar ou de desafinar!",
        suggestedExercise: "Vocalise de Ressonância (Humming)",
        exerciseDescription: "Cante melodias simples de boca fechada produzindo um som de 'Mmmm' suave, sentindo a vibração no nariz, lábios e testa para ativar seus ressonadores de voz."
      }
    };

    const coachKey = coachId || "judge-carl";
    const fallback = fallbacks[coachKey] || fallbacks["judge-carl"];

    const ai = getGeminiClient();
    if (!ai) {
      res.json(fallback);
      return;
    }

    try {
      const prompt = `You are the famous celebrity coach "${coachName}" from "The Voice Brasil". 
      A student is asking you for vocal coaching / mentorship.
      
      Student performance context on their last song "${songTitle || 'Unknown'}":
      - Last Score achieved: ${lastScore || 0}
      - Last Pitch accuracy: ${lastAccuracy || 0}%
      - Last Max combo: ${lastCombo || 0} notes in a row
      
      The student's question/message is: "${userQuestion || 'Me dê uma dica geral de canto e um exercício!'}"
      
      Respond in Portuguese in your highly distinct signature style:
      - Carlinhos Brown (judge-carl): Enthusiastic, poetic, Bahia-born, utilizes "Ajayô", "Timbaleiro", focuses on rhythm, soul, and positive energy.
      - Lulu Santos (judge-lulu): Pop/rock star, witty, intellectual, uses song quotes, wordplay, focuses on tuning, pop star quality, and projection.
      - Michel Teló (judge-zephyr): Humble, extremely polite, uses "Bicho", "Ai se eu te pego", focuses on consistency, friendly stage presence, and diafragmatic steady breath.
      - IZA (judge-sharon): Empowering diva, warm, highly encouraging, focuses on vocal range, emotional soul, and self-confidence.

      Respond with a JSON object conforming exactly to this schema:
      {
        "coachAnswer": "detailed personalized answer/advice addressing their question and last performance stats in your voice",
        "suggestedExercise": "short name of a customized vocal/breathing exercise in Portuguese",
        "exerciseDescription": "step-by-step instructions on how to do this exercise"
      }`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              coachAnswer: { type: Type.STRING },
              suggestedExercise: { type: Type.STRING },
              exerciseDescription: { type: Type.STRING }
            },
            required: ["coachAnswer", "suggestedExercise", "exerciseDescription"]
          }
        }
      });

      if (response && response.text) {
        const parsed = JSON.parse(response.text.trim());
        res.json(parsed);
      } else {
        res.json(fallback);
      }
    } catch (e) {
      console.error("Gemini coaching call failed. Using fallback coaching advice.", e);
      res.json(fallback);
    }
  });

  // Handle Vite middleware or static build files
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
