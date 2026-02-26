-- Tabla para guardar el consentimiento de autorización de datos personales
CREATE TABLE user_consents (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_type VARCHAR(50) NOT NULL DEFAULT 'data_authorization', -- Tipo de consentimiento
  accepted BOOLEAN NOT NULL DEFAULT FALSE, -- True si acepta, False si rechaza
  accepted_at TIMESTAMP WITH TIME ZONE, -- Fecha y hora de aceptación/rechazo
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ip_address VARCHAR(50), -- IP desde donde se aceptó (opcional)
  user_agent TEXT -- User agent del navegador (opcional)
);

-- Índice para búsquedas rápidas
CREATE INDEX idx_user_consents_user_id ON user_consents(user_id);
CREATE INDEX idx_user_consents_consent_type ON user_consents(consent_type);

-- Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_user_consents_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_user_consents_timestamp
BEFORE UPDATE ON user_consents
FOR EACH ROW
EXECUTE FUNCTION update_user_consents_timestamp();
