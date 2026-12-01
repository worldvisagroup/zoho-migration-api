import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  MigratedContactModel,
  MigratedLeadModel,
  MigratedSpouseSkillAssessmentModel,
  MigratedUserModel,
  MigratedVisaApplicationModel,
  UnifiedEntryModel,
} from '../../database/schema/index.js';
import { EnquiriesController } from './controllers/enquiries.controller.js';
import { EnquiriesRepository } from './repositories/enquiries.repository.js';
import { EnquiriesService } from './services/enquiries.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'MigratedLead', schema: MigratedLeadModel.schema },
      { name: 'MigratedContact', schema: MigratedContactModel.schema },
      { name: 'MigratedVisaApplication', schema: MigratedVisaApplicationModel.schema },
      {
        name: 'MigratedSpouseSkillAssessment',
        schema: MigratedSpouseSkillAssessmentModel.schema,
      },
      { name: 'UnifiedEntry', schema: UnifiedEntryModel.schema },
      { name: 'MigratedUser', schema: MigratedUserModel.schema },
    ]),
  ],
  controllers: [EnquiriesController],
  providers: [EnquiriesRepository, EnquiriesService],
  exports: [EnquiriesService, EnquiriesRepository],
})
export class EnquiriesModule {}
