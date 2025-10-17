import { DataTypes, InferAttributes, InferCreationAttributes, Model } from 'sequelize';
import { initSequelize, sequelize as sharedSequelize } from '@shared/libs';

/**
 * Modèle Sequelize représentant un utilisateur.
 * Champs: id, email (unique), passwordHash, role ("user" | "admin").
 */
export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: number;
  declare email: string;
  declare passwordHash: string;
  declare role: 'user' | 'admin';
}

// Initialisation du modèle (appelée à l'import du fichier)
const sequelize = sharedSequelize ?? initSequelize();

User.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM('user', 'admin'),
      allowNull: false,
      defaultValue: 'user',
    },
  },
  {
    sequelize,
    tableName: 'users',
    timestamps: true,
    underscored: true,
  }
);

export async function syncUserModel(): Promise<void> {
  /**
   * Synchronise la table users si nécessaire (en dev). En production, utilisez des migrations.
   */
  await User.sync();
}