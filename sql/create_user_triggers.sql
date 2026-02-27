-- ============================================
-- TRIGGER SIMPLE: Crear perfil automáticamente
-- ============================================

-- Eliminar todo anterior
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- Crear función
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- Insertar perfil solo si no existe
  INSERT INTO public.profiles (id, email, full_name, phone, document_id)
  VALUES (new.id, new.email, COALESCE(new.user_metadata->>'full_name', 'Usuario'), '', '')
  ON CONFLICT DO NOTHING;
  
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Crear trigger
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Verificar que el trigger fue creado
SELECT trigger_name FROM information_schema.triggers WHERE trigger_name = 'on_auth_user_created';


