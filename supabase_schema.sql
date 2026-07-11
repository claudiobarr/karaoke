-- Script SQL para criar a tabela de Leaderboard no console do seu projeto Supabase
-- Caminho: SQL Editor -> New Query -> Cole o script abaixo -> clique em Run.

-- 1. Tabela de Leaderboard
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

-- Ativa segurança RLS
ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;

-- Conceder privilégios
GRANT ALL PRIVILEGES ON TABLE public.leaderboard TO anon;
GRANT ALL PRIVILEGES ON TABLE public.leaderboard TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.leaderboard TO service_role;

-- Recriar as políticas RLS de forma segura para leaderboard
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


-- 2. Tabela de Músicas (Customizadas ou Catálogo)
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

-- Ativa segurança RLS
ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;

-- Conceder privilégios
GRANT ALL PRIVILEGES ON TABLE public.songs TO anon;
GRANT ALL PRIVILEGES ON TABLE public.songs TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.songs TO service_role;

-- Recriar as políticas RLS de forma segura para songs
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


-- 3. Tabela de Progresso do Usuário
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

-- Ativa segurança RLS
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;

-- Conceder privilégios
GRANT ALL PRIVILEGES ON TABLE public.user_progress TO anon;
GRANT ALL PRIVILEGES ON TABLE public.user_progress TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.user_progress TO service_role;

-- Recriar as políticas RLS de forma segura para user_progress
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


-- 4. Tabela de Crew (Amigos)
CREATE TABLE IF NOT EXISTS public.crew (
    id text PRIMARY KEY,
    name text NOT NULL,
    status text DEFAULT 'Offline',
    online boolean DEFAULT false,
    "avatarUrl" text,
    "ownerUsername" text DEFAULT 'anonymous'
);

-- Ativa segurança RLS
ALTER TABLE public.crew ENABLE ROW LEVEL SECURITY;

-- Conceder privilégios
GRANT ALL PRIVILEGES ON TABLE public.crew TO anon;
GRANT ALL PRIVILEGES ON TABLE public.crew TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.crew TO service_role;

-- Recriar as políticas RLS de forma segura para crew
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
