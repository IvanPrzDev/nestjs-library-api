import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum BookGenre {
  FICTION = 'fiction',
  NON_FICTION = 'non_fiction',
  MYSTERY = 'mystery',
  ROMANCE = 'romance',
  DRAMA = 'drama',
  THRILLER = 'thriller',
  SCIENCE_FICTION = 'science_fiction',
  FANTASY = 'fantasy',
  HORROR = 'horror',
  BIOGRAPHY = 'biography',
  AUTOBIOGRAPHY = 'autobiography',
  HISTORY = 'history',
  CHILDREN = 'children',
  YOUNG_ADULT = 'young_adult',
  SELF_HELP = 'self_help',
  CLASSICS = 'classics',
  COMEDY = 'comedy',
  WESTERN = 'western',
  LITERATURE = 'literature',
}

@Schema({ timestamps: true })
export class Book extends Document {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  author: string;

  @Prop({ unique: true, sparse: true })
  isbn: string;

  @Prop()
  publishedYear: number;

  @Prop({ enum: BookGenre, default: BookGenre.LITERATURE })
  genre: BookGenre;

  @Prop()
  description: string;

  @Prop({ default: true })
  available: boolean;

  @Prop()
  availabilityReason?: string;
}

export const BookSchema = SchemaFactory.createForClass(Book);
