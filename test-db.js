import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

console.log("Supabase URL:", supabaseUrl);
console.log("Supabase Anon Key length:", supabaseAnonKey ? supabaseAnonKey.length : 0);

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testSupabase() {
  console.log("\n--- Testando conexão direta com Supabase JS Client ---");
  try {
    const { data, error } = await supabase
      .from('leaderboard')
      .select('id')
      .limit(1);
    
    if (error) {
      console.error("Erro no cliente Supabase:", error);
    } else {
      console.log("Sucesso! Tabela 'leaderboard' existe e retornou:", data);
    }
  } catch (err) {
    console.error("Erro inesperado no Supabase:", err);
  }
}

async function testMcp() {
  console.log("\n--- Testando conexão com o MCP da Supabase ---");
  let mcpToken = process.env.SUPABASE_MCP_TOKEN || "";
  
  try {
    const globalConfigPath = "C:\\Users\\san_b\\.gemini\\antigravity-ide\\mcp_config.json";
    if (fs.existsSync(globalConfigPath)) {
      const config = JSON.parse(fs.readFileSync(globalConfigPath, "utf8"));
      const token = (config?.mcpServers?.["supabase-postgres"] || config?.mcpServers?.supabase)?.headers?.Authorization?.replace("Bearer ", "");
      if (token && token.startsWith("sbp_")) {
        mcpToken = token;
        console.log("Usando token do mcp_config.json");
      }
    }
  } catch (e) {
    console.log("Erro ao ler mcp_config.json:", e.message);
  }

  console.log("MCP Token length:", mcpToken ? mcpToken.length : 0);

  const mcpUrl = "https://mcp.supabase.com/mcp?project_ref=stdixfnhwuiyqmxgmomh";
  try {
    console.log("Enviando initialize para o MCP...");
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
            name: "test-client",
            version: "1.0.0"
          }
        },
        id: 1
      })
    });

    const mcpSessionId = initResponse.headers.get("mcp-session-id");
    console.log("MCP Session ID:", mcpSessionId);

    if (!mcpSessionId) {
      console.log("Falha ao obter Session ID.");
      return;
    }

    console.log("\nExecutando script SQL completo via MCP...");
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
    `;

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

    console.log("Status do Call:", response.status);
    const resData = await response.json();
    console.log("Resultado do Call completo:\n", JSON.stringify(resData, null, 2));
  } catch (err) {
    console.error("Erro na chamada MCP:", err);
  }
}

async function run() {
  await testMcp();
  await testSupabase();
}

run();
