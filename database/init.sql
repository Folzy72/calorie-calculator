CREATE TABLE IF NOT EXISTS foods (
  id SERIAL PRIMARY KEY,
  name VARCHAR(160) NOT NULL UNIQUE,
  calories NUMERIC(7,2) NOT NULL,
  protein NUMERIC(7,2) NOT NULL DEFAULT 0,
  fat NUMERIC(7,2) NOT NULL DEFAULT 0,
  carbs NUMERIC(7,2) NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS diary_entries (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  food_id INTEGER NOT NULL REFERENCES foods(id),
  meal_type VARCHAR(20) NOT NULL CHECK (meal_type IN ('breakfast','lunch','dinner','snack')),
  grams NUMERIC(8,2) NOT NULL CHECK (grams > 0 AND grams <= 10000),
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_diary_user_date ON diary_entries(user_id, entry_date);
INSERT INTO foods (name,calories,protein,fat,carbs) VALUES
('Куриная грудка',165,31,3.6,0),('Яйцо куриное',157,12.7,10.9,0.7),('Рис белый варёный',130,2.7,0.3,28.2),
('Гречка варёная',110,4.2,1.1,21.3),('Овсянка на воде',71,2.5,1.5,12),('Картофель варёный',82,2,0.4,17),
('Банан',89,1.1,0.3,22.8),('Яблоко',52,0.3,0.2,13.8),('Творог 5%',121,17,5,1.8),
('Молоко 2.5%',52,2.8,2.5,4.7),('Хлеб белый',265,8,3.2,49),('Хлеб цельнозерновой',247,13,4.2,41),
('Говядина постная',187,26,9,0),('Лосось',208,20,13,0),('Тунец консервированный',116,26,1,0),
('Макароны варёные',157,5.8,0.9,30.9),('Огурец',15,0.7,0.1,3.6),('Помидор',18,0.9,0.2,3.9),
('Брокколи',34,2.8,0.4,6.6),('Морковь',41,0.9,0.2,9.6),('Сыр российский',363,23,29,0),
('Йогурт натуральный',60,4,3,5),('Миндаль',579,21.2,49.9,21.6),('Арахис',567,25.8,49.2,16.1),
('Оливковое масло',884,0,100,0),('Сливочное масло',748,0.5,82.5,0.8),('Шоколад молочный',535,7.6,29.7,59.4),
('Кефир 2.5%',53,2.9,2.5,4),('Апельсин',47,0.9,0.1,11.8),('Груша',57,0.4,0.1,15.2),
('Индейка филе',135,29,1.5,0),('Свинина постная',242,27,14,0),('Фасоль варёная',127,8.7,0.5,22.8),
('Чечевица варёная',116,9,0.4,20.1),('Авокадо',160,2,14.7,8.5),('Капуста белокочанная',25,1.3,0.1,5.8),
('Креветки',99,24,0.3,0.2),('Картофель фри',312,3.4,15,41),('Пицца сырная',266,11,10,33),
('Сметана 15%',162,2.6,15,3.6),('Мёд',304,0.3,0,82.4),('Изюм',299,3.1,0.5,79.2)
ON CONFLICT (name) DO NOTHING;
