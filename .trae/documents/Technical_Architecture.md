## 1. 架构设计
系统采用前后端分离但后端无服务器化的 (Serverless) 全栈架构，通过前端直连 Supabase 提供后端与数据能力。

```mermaid
graph TD
    subgraph Frontend ["前端 (React + Vite)"]
        UI["UI 组件层 (Tailwind)"]
        State["状态管理与 Hooks"]
        Router["路由 (React Router)"]
        API_Client["API 客户端 (@supabase/supabase-js)"]
    end

    subgraph Backend_Data ["云端服务 (Supabase)"]
        Auth["认证服务 (Supabase Auth)"]
        DB["PostgreSQL 数据库"]
        RLS["行级安全策略 (Row Level Security)"]
    end

    UI --> State
    State --> API_Client
    Router --> UI
    API_Client --> Auth
    API_Client --> DB
    DB --> RLS
```

## 2. 技术说明
- **前端框架**: React@18 + Vite
- **UI 组件库**: Tailwind CSS@3 + Lucide React (图标)
- **路由**: react-router-dom@6
- **数据与认证**: @supabase/supabase-js (通过直接与 Supabase 交互，实现登录、注册、数据CRUD)
- **后端架构**: 完全依赖 Supabase (PostgreSQL + Auth + RLS) 替代传统后端，确保逻辑严密且高度安全。
- **初始化工具**: vite-init 或 `npm create vite@latest`

## 3. 路由定义
| 路由 | 用途 |
|------|------|
| /login | 登录页面 (未鉴权时重定向至此) |
| / | 仪表盘首页 (需鉴权，受保护路由) |
| /projects | 项目数据管理列表页 (需鉴权) |
| /settings | 个人设置与资料页 (需鉴权) |

## 4. API 定义 (数据层交互)
通过 Supabase Client JS 直接与数据库交互。
TypeScript 类型定义示例:
```typescript
export interface UserProfile {
  id: string; // UUID, 关联 Auth
  email: string;
  full_name: string | null;
  role: 'admin' | 'user';
  created_at: string;
}

export interface Project {
  id: string; // UUID
  name: string;
  description: string | null;
  status: 'active' | 'completed' | 'archived';
  owner_id: string; // 关联 UserProfile.id
  created_at: string;
}
```

## 5. 数据模型
### 5.1 数据模型定义
```mermaid
erDiagram
    AUTH_USERS ||--o{ PROFILES : "1:1 extension"
    PROFILES ||--o{ PROJECTS : "owns"
    
    PROFILES {
        uuid id PK "references auth.users"
        string email
        string full_name
        string role
        timestamp created_at
    }
    
    PROJECTS {
        uuid id PK
        string name
        string description
        string status
        uuid owner_id FK
        timestamp created_at
    }
```

### 5.2 数据定义语言 (DDL & RLS)
系统将依赖以下 SQL 脚本在 Supabase 中进行初始化：

```sql
-- 1. 创建 profiles 表
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. 创建 projects 表
CREATE TABLE projects (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  owner_id UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. 开启 Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- 4. 配置 Profiles 策略
CREATE POLICY "用户可查看公开资料" ON profiles FOR SELECT USING (true);
CREATE POLICY "用户只能更新自己的资料" ON profiles FOR UPDATE USING (auth.uid() = id);

-- 5. 配置 Projects 策略
CREATE POLICY "用户可查看自己的项目" ON projects FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "用户可创建自己的项目" ON projects FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "用户可更新自己的项目" ON projects FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "用户可删除自己的项目" ON projects FOR DELETE USING (auth.uid() = owner_id);

-- 6. 配置触发器（当有新用户注册时自动创建 profile 记录，可选）
```
