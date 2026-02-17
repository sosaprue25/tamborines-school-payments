-- Crear tabla de grados
CREATE TABLE grades (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT
);

-- Agregar columna grade_id a students y quitar grade string
ALTER TABLE students
  ADD COLUMN grade_id INTEGER REFERENCES grades(id),
  DROP COLUMN grade;

-- Opcional: migrar datos existentes si es necesario antes de eliminar grade
-- (No incluido aquí, requiere script adicional si hay datos previos)
